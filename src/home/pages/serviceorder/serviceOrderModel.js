/* global BigInt */
export const PAYMENT_METHODS = {
  BOLETO: "Boleto", TRANSFERENCIA: "Transferência bancária", DINHEIRO: "Dinheiro",
  CHEQUE: "Cheque", CARTAO_CREDITO: "Cartão de crédito", CARTAO_DEBITO: "Cartão de débito", PIX: "PIX",
};
export const STATUS_LABELS = {
  EM_ABERTO: "Em aberto", NAO_APROVADO: "Não aprovado", EM_EXECUCAO: "Em execução",
  A_RECEBER: "A receber", PAGO_PARCIAL: "Pago parcialmente", PAGO: "Pago",
};
export const canEditOrder = (status) => ["EM_ABERTO", "NAO_APROVADO"].includes(status);
export const emptyOrder = () => ({
  id: null, numeroOs: null, status: null, customer: null, services: [], discount: null,
  paymentCondition: null, paymentMethods: [], official: null,
});

const normalizeDecimal = (value) => String(value ?? "").trim().replace(",", ".");
// Prices stay decimal strings in the form. All preview arithmetic uses integer cents.
export const moneyCents = (value) => {
  const text = normalizeDecimal(value);
  if (!/^\d{1,17}(?:\.\d{1,2})?$/.test(text)) return null;
  const [integer, fraction = ""] = text.split(".");
  return BigInt(integer) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
};
export const centsDecimal = (cents) => `${cents / BigInt(100)}.${String(cents % BigInt(100)).padStart(2, "0")}`;
export const formatMoney = (cents) => {
  if (typeof cents !== "bigint" || cents < BigInt(0)) return "R$ —";
  const integer = String(cents / BigInt(100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `R$ ${integer},${String(cents % BigInt(100)).padStart(2, "0")}`;
};
const MAX_MONEY = BigInt("9999999999999999999");
const canSendMoney = (value) => {
  const cents = moneyCents(value);
  return cents !== null && cents <= BigInt(Number.MAX_SAFE_INTEGER) && moneyCents(Number(normalizeDecimal(value))) === cents;
};
export const validQuantity = (value) => /^\d{1,15}$/.test(String(value)) && BigInt(value) > BigInt(0);
const safeApiMoney = (value) => {
  const cents = moneyCents(value);
  if (!canSendMoney(value)) {
    throw new Error("O valor excede a precisão monetária suportada pela interface.");
  }
  return Number(centsDecimal(cents));
};
export const validateItems = (items) => {
  if (!items.length) return "Adicione pelo menos um serviço.";
  for (const item of items) {
    if (!item.serviceId) return "Selecione um serviço do catálogo.";
    if (!validQuantity(item.quantity)) return "A quantidade deve ser um inteiro positivo de até 15 dígitos.";
    const price = moneyCents(item.unitPrice);
    if (price === null) return "Informe um valor unitário não negativo, com até duas casas decimais.";
    if (!canSendMoney(item.unitPrice)) return "O valor unitário excede a precisão monetária suportada pela interface.";
    if (price * BigInt(item.quantity) > MAX_MONEY) return "O total do item aceita até 17 inteiros e duas casas decimais.";
    if ((item.observation || "").length > 5000) return "A observação aceita até 5000 caracteres.";
  }
  return "";
};
export const previewOrder = (order) => {
  let subtotal = BigInt(0);
  for (const item of order.services) {
    const price = moneyCents(item.unitPrice);
    if (price !== null && validQuantity(item.quantity)) subtotal += price * BigInt(item.quantity);
  }
  const value = moneyCents(order.discount?.value) ?? BigInt(0);
  const discount = order.discount?.type === "PERCENTUAL"
    ? (subtotal * value + BigInt(5000)) / BigInt(10000)
    : order.discount?.type === "VALOR" ? value : BigInt(0);
  return { subtotal, discount, total: subtotal - discount };
};
export const validateDiscount = (discount, subtotal) => {
  if (!discount) return "";
  const value = moneyCents(discount.value);
  if (!["VALOR", "PERCENTUAL"].includes(discount.type) || value === null) return "Informe um desconto válido, não negativo e com até duas casas decimais.";
  if (!canSendMoney(discount.value)) return "O desconto excede a precisão monetária suportada pela interface.";
  if (discount.type === "PERCENTUAL" && value > BigInt(10000)) return "O percentual deve estar entre 0 e 100.";
  if (discount.type === "VALOR" && value > subtotal) return "O desconto não pode superar o subtotal.";
  return "";
};
export const validatePayment = (payment, methods, total) => {
  if (!payment && methods.length) return "Defina a condição de pagamento para os meios selecionados.";
  if (!payment) return "";
  if (!["A_VISTA", "PARCELADO"].includes(payment.condition)) return "Selecione uma condição de pagamento válida.";
  if (methods.some((method) => !PAYMENT_METHODS[method])) return "Há um meio de pagamento inválido.";
  if (payment.condition === "PARCELADO") {
    if (!/^\d+$/.test(String(payment.installments)) || Number(payment.installments) < 1 || Number(payment.installments) > 2147483647) return "Informe uma quantidade de parcelas inteira entre 1 e 2147483647.";
    const entry = moneyCents(payment.entry === "" ? "0" : payment.entry);
    if (entry === null || !canSendMoney(payment.entry || "0")) return "Informe uma entrada não negativa com até duas casas decimais e precisão válida.";
    if (entry > total) return "A entrada não pode superar o total da OS. Revise as condições de pagamento.";
  }
  return "";
};
export const validateOrder = (order) => {
  const preview = previewOrder(order);
  return [
    !order.customer?.id && "Selecione um cliente.", validateItems(order.services),
    validateDiscount(order.discount, preview.subtotal),
    preview.subtotal > MAX_MONEY && "O subtotal aceita até 17 inteiros e duas casas decimais.",
    validatePayment(order.paymentCondition, order.paymentMethods, preview.total),
  ].filter(Boolean);
};

export const mapOrderFromApi = (data, previous = emptyOrder()) => ({
  ...emptyOrder(), id: data.id, numeroOs: data.numeroOs, status: data.status,
  customer: { ...(previous.customer?.id === data.clienteId ? previous.customer : {}),
    id: data.clienteId, name: data.clienteNome || (previous.customer?.id === data.clienteId ? previous.customer.name : "Cliente selecionado") },
  services: (data.servicos || []).map((item) => ({
    id: item.id, serviceId: item.servicoId,
    name: previous.services.find((old) => old.id === item.id || (!old.id && old.serviceId === item.servicoId))?.name || `Serviço ${item.servicoId}`,
    quantity: String(item.quantidade), unitPrice: String(item.valorUnitarioCobrado), observation: item.observacao || "",
  })),
  discount: data.desconto?.tipo ? { type: data.desconto.tipo, value: String(data.desconto.valor) } : null,
  paymentCondition: data.pagamento?.condicao ? {
    condition: data.pagamento.condicao, entry: data.pagamento.valorEntrada == null ? "" : String(data.pagamento.valorEntrada),
    installments: data.pagamento.quantidadeParcelas == null ? "" : String(data.pagamento.quantidadeParcelas),
    description: data.pagamento.descricaoParcelamento || "", details: data.pagamento.detalhes || "",
  } : null,
  paymentMethods: [...new Set(data.pagamento?.meios || [])],
  official: { subtotal: moneyCents(data.valorSubtotal), total: moneyCents(data.valorTotal), discount: moneyCents(data.desconto?.valorDescontoCalculado ?? 0) },
});
export const mapOrderToApi = (order, isUpdate = false) => {
  const errors = validateOrder(order);
  if (errors.length) throw new Error(errors[0]);
  const condition = order.paymentCondition;
  return {
    clienteId: order.customer.id,
    servicos: order.services.map((item) => ({
      ...(isUpdate && item.id ? { id: item.id } : {}), servicoId: item.serviceId,
      quantidade: Number(item.quantity), valorUnitario: safeApiMoney(item.unitPrice),
      observacao: item.observation?.trim() || null,
    })),
    desconto: order.discount ? { tipo: order.discount.type, valor: safeApiMoney(order.discount.value) } : null,
    // Always send the confirmed array, including [] to explicitly remove previous methods.
    pagamento: {
      condicao: condition?.condition || null,
      ...(condition?.condition === "PARCELADO" ? {
        valorEntrada: safeApiMoney(condition.entry || "0"), quantidadeParcelas: Number(condition.installments),
        descricaoParcelamento: condition.description?.trim() || null,
      } : {}),
      ...(condition ? { detalhes: condition.details?.trim() || null } : {}),
      meios: [...new Set(order.paymentMethods)],
    },
  };
};
export const getOrderError = (error) => {
  const status = error?.response?.status;
  const defaults = {
    400: "Confira os dados informados.", 401: "Sua sessão expirou. Faça login novamente.",
    403: "Você não possui permissão para esta operação.", 404: "Ordem de serviço ou recurso vinculado não encontrado.",
    409: "O estado atual da OS não permite esta alteração. Recarregue a OS para consultar o status atualizado.",
  };
  const data = error?.response?.data;
  const message = data?.message || data?.detail;
  if ([400, 409].includes(status) && typeof message === "string") return message;
  if (defaults[status]) return defaults[status];
  return error?.response ? "Não foi possível concluir a operação. Tente novamente." : "Não foi possível conectar ao servidor. Tente novamente.";
};
