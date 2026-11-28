/* global BigInt */
import { canEditOrder, emptyOrder, formatMoney, getOrderError, mapOrderFromApi, mapOrderToApi,
  moneyCents, previewOrder, validateDiscount, validateItems, validateOrder, validatePayment, validQuantity } from "./serviceOrderModel";

const item = (overrides = {}) => ({ id: "item-1", serviceId: "service-1", quantity: "2", unitPrice: "150.00", observation: "Negociado", ...overrides });
const order = (overrides = {}) => ({ ...emptyOrder(), customer: { id: "customer-1", name: "Ana" }, services: [item()], ...overrides });

test.each(["Ana", "529.982.247-25", "11.222.333/0001-81"])("payload contém somente UUID do cliente (%s)", (name) => {
  const payload = mapOrderToApi(order({ customer: { id: "customer-1", name, cpfCnpj: name } }));
  expect(payload.clienteId).toBe("customer-1"); expect(payload).not.toHaveProperty("customer");
});
test.each(["0", "-1", "1.5", "1000000000000000", "abc", ""])("rejeita quantidade %s", (quantity) => expect(validateItems([item({ quantity })])).toMatch(/quantidade/));
test("aceita o máximo de 15 dígitos sem perda de precisão", () => {
  expect(validQuantity("999999999999999")).toBe(true);
  expect(mapOrderToApi(order({ services: [item({ quantity: "999999999999999", unitPrice: "0.01" })] })).servicos[0].quantidade).toBe(999999999999999);
});
test.each(["-0.01", "1.001", "R$ 10,00", "NaN", ""])("rejeita preço %s", (unitPrice) => expect(validateItems([item({ unitPrice })])).not.toBe(""));
test("impede perda de centavos em valores além da precisão do JSON numérico", () => expect(validateItems([item({ unitPrice: "99999999999999999.99" })])).toMatch(/precisão/));
test("soma itens em centavos sem erro de ponto flutuante", () => {
  const preview = previewOrder(order({ services: [item({ quantity: "3", unitPrice: "0.10" }), item({ quantity: "1", unitPrice: "0.20" })] }));
  expect(formatMoney(preview.total)).toBe("R$ 0,50");
});
test.each([["PERCENTUAL", "10", "270.00"], ["VALOR", "20,50", "279.50"], ["PERCENTUAL", "100", "0.00"]])("aplica desconto %s de %s", (type, value, total) => {
  expect(previewOrder(order({ discount: { type, value } })).total).toBe(moneyCents(total));
});
test("arredonda percentual HALF_UP como o servidor", () => expect(previewOrder(order({ services: [item({ quantity: "1", unitPrice: "0.05" })], discount: { type: "PERCENTUAL", value: "10" } })).discount).toBe(BigInt(1)));
test.each([["PERCENTUAL", "100.01"], ["VALOR", "300.01"], ["VALOR", "-1"], ["VALOR", "1.001"]])("valida desconto inválido %s %s", (type, value) => expect(validateDiscount({ type, value }, moneyCents("300"))).not.toBe(""));
test("entrada é revalidada quando o total diminui", () => expect(validatePayment({ condition: "PARCELADO", installments: "3", entry: "200" }, ["PIX"], moneyCents("100"))).toMatch(/entrada/));
test.each(["0", "-1", "1.5", "2147483648", ""])("rejeita parcelas %s", (installments) => expect(validatePayment({ condition: "PARCELADO", installments, entry: "0" }, [], moneyCents("300"))).toMatch(/parcelas/));
test("meios exigem uma condição no contrato real", () => expect(validatePayment(null, ["PIX"], moneyCents("300"))).toMatch(/condição/));
test("à vista não envia campos exclusivos de parcelamento", () => {
  const payload = mapOrderToApi(order({ paymentCondition: { condition: "A_VISTA", entry: "50", installments: "3", description: "Antigo", details: "Detalhe" }, paymentMethods: ["PIX", "CHEQUE"] }));
  expect(payload.pagamento).toEqual({ condicao: "A_VISTA", detalhes: "Detalhe", meios: ["PIX", "CHEQUE"] });
});
test("parcelado envia entrada e parcelas numéricas e enums corretos", () => {
  expect(mapOrderToApi(order({ paymentCondition: { condition: "PARCELADO", entry: "50,00", installments: "3", description: "Mensal" }, paymentMethods: ["PIX", "CHEQUE"] })).pagamento)
    .toEqual({ condicao: "PARCELADO", valorEntrada: 50, quantidadeParcelas: 3, descricaoParcelamento: "Mensal", detalhes: null, meios: ["PIX", "CHEQUE"] });
});
test("GET e PUT preservam IDs distintos do mesmo serviço e preços históricos", () => {
  const loaded = mapOrderFromApi({ id: "os-1", clienteId: "c-1", clienteNome: "Ana", status: "EM_ABERTO",
    servicos: [{ id: "i-1", servicoId: "s-1", quantidade: 2, valorUnitarioCobrado: 75, observacao: "Histórico" }, { id: "i-2", servicoId: "s-1", quantidade: 1, valorUnitarioCobrado: 80 }],
    desconto: { tipo: "VALOR", valor: 5, valorDescontoCalculado: 5 }, valorSubtotal: 230, valorTotal: 225,
    pagamento: { condicao: "A_VISTA", meios: ["PIX"] } });
  const payload = mapOrderToApi(loaded, true);
  expect(payload.servicos).toEqual([{ id: "i-1", servicoId: "s-1", quantidade: 2, valorUnitario: 75, observacao: "Histórico" }, { id: "i-2", servicoId: "s-1", quantidade: 1, valorUnitario: 80, observacao: null }]);
  expect(loaded.official.total).toBe(moneyCents("225"));
  expect(loaded.customer).not.toHaveProperty("cpfCnpj");
});
test("POST não envia identificadores de itens existentes", () => expect(mapOrderToApi(order()).servicos[0]).not.toHaveProperty("id"));
test("PUT envia array vazio explícito para remover meios e desconto nulo", () => {
  const payload = mapOrderToApi(order(), true);
  expect(payload.pagamento.meios).toEqual([]); expect(payload.desconto).toBeNull();
});
test("sem cliente e sem serviços impede persistência", () => {
  expect(validateOrder(emptyOrder())).toHaveLength(2); expect(() => mapOrderToApi(emptyOrder())).toThrow();
});
test.each(["EM_ABERTO", "NAO_APROVADO"])("permite edição em %s", (status) => expect(canEditOrder(status)).toBe(true));
test.each(["EM_EXECUCAO", "A_RECEBER", "PAGO_PARCIAL", "PAGO", "DESCONHECIDO", null])("bloqueia edição em %s", (status) => expect(canEditOrder(status)).toBe(false));
test.each([400, 401, 403, 404, 409, 500])("apresenta erro HTTP %s", (status) => expect(getOrderError({ response: { status } })).toEqual(expect.any(String)));
test("usa validação da API e mensagem amigável para rede", () => {
  expect(getOrderError({ response: { status: 400, data: { message: "Quantidade inválida" } } })).toBe("Quantidade inválida");
  expect(getOrderError(new Error("stack interno"))).toMatch(/conectar/);
});
