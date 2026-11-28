import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import api from "../../../config/axiosConfig";
import ServiceOrderFormPage from "./ServiceOrderFormPage";

jest.mock("../../../config/axiosConfig", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
// JSDOM has no element layout. Focus trapping is exercised by the shared component in the browser.
jest.mock("focus-trap-react", () => ({ __esModule: true, default: ({ children }) => children }));
jest.mock("../../../services/addressService", () => ({ getAddressByCep: jest.fn().mockResolvedValue({}) }));

const customerId = "5e0d9c1f-94c8-4db6-98d3-962f9a26f488";
const osId = "6e0d9c1f-94c8-4db6-98d3-962f9a26f488";
const customer = { id: customerId, tipoPessoa: "PF", nomeCompleto: "Ana Silva", cpf: "52998224725" };
const catalog = [{ id: "s1", nome: "Instalação", categoria: "Elétrica", tipoCobranca: "REAL", valorBase: 150 }, { id: "s2", nome: "Inspeção", categoria: "Elétrica", tipoCobranca: "REAL", valorBase: 80 }];
let stored;
const initial = (status = "EM_ABERTO") => ({
  id: osId, numeroOs: 12, clienteId: customerId, clienteNome: "Ana Silva", status,
  servicos: [{ id: "historical-item", servicoId: "s1", quantidade: 2, valorUnitarioCobrado: 75, valorTotalItem: 150, observacao: "Preço combinado" }],
  valorSubtotal: 150, valorTotal: 150, desconto: null,
  pagamento: { condicao: "A_VISTA", meios: ["PIX", "CHEQUE"] },
});
const responseFromPayload = (payload) => {
  const servicos = payload.servicos.map((item, index) => ({ id: item.id || `item-${index}`, servicoId: item.servicoId, quantidade: item.quantidade,
    valorUnitarioCobrado: item.valorUnitario, valorTotalItem: item.quantidade * item.valorUnitario, observacao: item.observacao }));
  const subtotal = servicos.reduce((sum, item) => sum + item.valorTotalItem, 0);
  const discount = payload.desconto ? payload.desconto.tipo === "VALOR" ? payload.desconto.valor : Math.round(subtotal * payload.desconto.valor) / 100 : 0;
  return { id: osId, numeroOs: 12, clienteId: payload.clienteId, clienteNome: "Ana Silva", status: "EM_ABERTO", servicos,
    valorSubtotal: subtotal, valorTotal: subtotal - discount,
    desconto: payload.desconto ? { ...payload.desconto, valorDescontoCalculado: discount } : null, pagamento: payload.pagamento };
};
beforeEach(() => {
  stored = initial();
  api.get.mockImplementation(async (url, options) => {
    if (url === "/api/clientes") return { data: { items: [customer], total: 1 } };
    if (url === `/api/clientes/${customerId}`) return { data: customer };
    if (url === "/api/servicos") return { data: { items: catalog.filter((item) => !options?.params?.nome || item.nome.includes(options.params.nome)), total: 2 } };
    if (url.startsWith("/api/servicos/")) return { data: catalog.find((item) => item.id === url.split("/").pop()) };
    if (url === `/api/ordens-servico/${osId}`) return { data: stored };
    throw new Error(`Unexpected GET: ${url}`);
  });
  api.post.mockImplementation(async (url, payload) => {
    if (url === "/api/clientes") return { data: { ...customer, nomeCompleto: payload.nomeCompleto } };
    stored = responseFromPayload(payload); return { data: stored };
  });
  api.put.mockImplementation(async (_, payload) => { stored = responseFromPayload(payload); return { data: stored }; });
});
const openPage = (path = "/os/novo", entries) => {
  const router = createMemoryRouter([
    { path: "/os/novo", element: <ServiceOrderFormPage /> },
    { path: "/os/:id/editar", element: <ServiceOrderFormPage /> },
    { path: "/pedidos", element: <h1>Listagem de ordens</h1> },
  ], { initialEntries: entries || [path] });
  return { router, ...render(<RouterProvider router={router} />) };
};
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const selectCustomer = async () => {
  click(/Selecione um cliente/); fireEvent.click(await screen.findByRole("button", { name: /Ana Silva/ }));
};
const addService = async (name = "Instalação", index = 1) => {
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(`Adicionar ${name}`) }));
  await screen.findByLabelText(`Quantidade do item ${index}`);
};
const loadEdit = async (status = "EM_ABERTO") => {
  stored.status = status; const result = openPage(`/os/${osId}/editar`);
  await screen.findByText(/OS 12 ·/); return result;
};

test("desabilita salvar sem cliente e sem serviços", async () => {
  openPage(); expect(screen.getByRole("button", { name: "SALVAR ORDEM DE SERVIÇO" })).toBeDisabled();
  await selectCustomer(); expect(screen.getByRole("button", { name: "SALVAR ORDEM DE SERVIÇO" })).toBeDisabled();
  expect(screen.getByText(/CPF: 52998224725/)).toBeInTheDocument();
});
test.each([["Ana", "nome", "Ana"], ["529.982.247-25", "documento", "52998224725"], ["11.222.333/0001-81", "documento", "11222333000181"]])("pesquisa cliente por %s usando E05", async (term, field, expected) => {
  openPage(); click(/Selecione um cliente/);
  change("Buscar cliente por nome, CPF ou CNPJ", term);
  await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/clientes", { params: expect.objectContaining({ [field]: expected }) }));
  fireEvent.click(await screen.findByRole("button", { name: /Ana Silva/ }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
test("serviços permitem adicionar, editar, remover e reabrir sem perder cliente", async () => {
  openPage(); await selectCustomer(); click(/^Serviços/);
  await addService(); await addService("Inspeção", 2);
  change("Quantidade do item 1", "3"); change("Valor unitário do item 1", "100,50"); change("Observação do item 1", "Negociado");
  click("Remover item 2"); click("Confirmar");
  expect(screen.getByText(/1 serviço\(s\) · Subtotal: R\$ 301,50/)).toBeInTheDocument();
  expect(screen.getByText("Ana Silva")).toBeInTheDocument(); click(/^Serviços/);
  expect(screen.getByLabelText("Valor unitário do item 1")).toHaveValue("100,50");
  change("Quantidade do item 1", "9"); click("Cancelar"); click(/^Serviços/);
  expect(screen.getByLabelText("Quantidade do item 1")).toHaveValue("3");
  expect(screen.getByLabelText("Observação do item 1")).toHaveValue("Negociado");
});
test.each([["Quantidade do item 1", "0", /quantidade/], ["Quantidade do item 1", "1.5", /quantidade/], ["Valor unitário do item 1", "-1", /valor unitário/]])("valida %s = %s antes de confirmar", async (label, value, message) => {
  openPage(); click(/^Serviços/); await addService(); change(label, value); click("Confirmar");
  expect(screen.getByRole("alert")).toHaveTextContent(message);
});
test("cancelar desconto e meios conserva os valores confirmados", async () => {
  await loadEdit(); click(/^Desconto/); change("Tipo de desconto", "PERCENTUAL"); change("Percentual (%)", "10"); click("Confirmar");
  expect(screen.getByText("R$ 135,00")).toBeInTheDocument();
  click(/^Desconto/); change("Percentual (%)", "30"); click("Cancelar");
  click(/^Meios de pagamento/); fireEvent.click(screen.getByLabelText("PIX")); click("Cancelar");
  click(/^Meios de pagamento/); expect(screen.getByLabelText("PIX")).toBeChecked(); expect(screen.getByLabelText("Cheque")).toBeChecked(); click("Cancelar");
  click(/^Desconto/); expect(screen.getByLabelText("Percentual (%)")).toHaveValue("10");
});
test("reduzir serviços preserva a entrada e comunica que pagamento precisa de revisão", async () => {
  await loadEdit(); click(/^Condições de pagamento/); change("Condição", "PARCELADO"); change("Quantidade de parcelas", "2"); change("Valor de entrada (R$)", "140"); click("Confirmar");
  click(/^Serviços/); change("Quantidade do item 1", "1"); click("Confirmar");
  expect(screen.getByText(/A entrada não pode superar o total/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "SALVAR ALTERAÇÕES" })).toBeDisabled();
  click(/^Condições de pagamento/); expect(screen.getByLabelText("Valor de entrada (R$)")).toHaveValue("140");
});
test("reutiliza cadastro E05 e seleciona o cliente criado preservando serviços", async () => {
  openPage(); click(/^Serviços/); await addService(); click("Confirmar"); click(/Criar Cliente/);
  change("NOME COMPLETO", "Maria Nova"); change("CPF", "52998224725"); change("CEP*", "87700000");
  fireEvent.submit(screen.getByLabelText("NOME COMPLETO").closest("form"));
  await screen.findByText("Maria Nova");
  expect(api.post).toHaveBeenCalledWith("/api/clientes", expect.objectContaining({ nomeCompleto: "Maria Nova", cpf: "52998224725" }));
  expect(screen.getByText(/1 serviço\(s\)/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "SALVAR ORDEM DE SERVIÇO" })).toBeEnabled();
});
test("falha no cadastro mantém o modal e a OS", async () => {
  api.post.mockRejectedValueOnce({ response: { status: 409, data: { message: "Cliente já cadastrado" } } });
  openPage(); click(/^Serviços/); await addService(); click("Confirmar"); click(/Criar Cliente/);
  change("NOME COMPLETO", "Maria Nova"); change("CPF", "52998224725"); change("CEP*", "87700000");
  fireEvent.submit(screen.getByLabelText("NOME COMPLETO").closest("form"));
  await screen.findByText("Cliente já cadastrado"); expect(screen.getByLabelText("NOME COMPLETO")).toHaveValue("Maria Nova");
  expect(screen.getByText(/1 serviço\(s\)/)).toBeInTheDocument();
});
test("POST → GET → PUT → GET integra a composição completa e mantém IDs e preços", async () => {
  const view = openPage(); await selectCustomer(); click(/^Serviços/); await addService(); change("Quantidade do item 1", "2"); await addService("Inspeção", 2); click("Confirmar");
  click(/^Desconto/); change("Tipo de desconto", "PERCENTUAL"); change("Percentual (%)", "10"); click("Confirmar");
  click(/^Condições de pagamento/); change("Condição", "PARCELADO"); change("Valor de entrada (R$)", "50"); change("Quantidade de parcelas", "3"); change("Descrição do parcelamento", "Mensal"); click("Confirmar");
  click(/^Meios de pagamento/); fireEvent.click(screen.getByLabelText("PIX")); fireEvent.click(screen.getByLabelText("Cheque")); click("Confirmar");
  expect(screen.getByText("R$ 342,00")).toBeInTheDocument(); click("SALVAR ORDEM DE SERVIÇO");
  await screen.findByRole("button", { name: "SALVAR ALTERAÇÕES" }); await screen.findByText(/OS 12 ·/);
  expect(view.router.state.location.pathname).toBe(`/os/${osId}/editar`);
  expect(api.post).toHaveBeenCalledWith("/api/ordens-servico", {
    clienteId: customerId, servicos: [{ servicoId: "s1", quantidade: 2, valorUnitario: 150, observacao: null }, { servicoId: "s2", quantidade: 1, valorUnitario: 80, observacao: null }],
    desconto: { tipo: "PERCENTUAL", valor: 10 }, pagamento: { condicao: "PARCELADO", valorEntrada: 50, quantidadeParcelas: 3, descricaoParcelamento: "Mensal", detalhes: null, meios: ["PIX", "CHEQUE"] },
  });
  click(/^Serviços/); change("Quantidade do item 1", "3"); click("Confirmar");
  click(/^Meios de pagamento/); fireEvent.click(screen.getByLabelText("Cheque")); fireEvent.click(screen.getByLabelText("Boleto")); click("Confirmar"); click("SALVAR ALTERAÇÕES");
  await screen.findByText(/Valores confirmados pelo servidor\./, { selector: 'p.service-order-financial-note' });
  expect(api.put).toHaveBeenCalledWith(`/api/ordens-servico/${osId}`, expect.objectContaining({
    clienteId: customerId, servicos: [expect.objectContaining({ id: "item-0", quantidade: 3, valorUnitario: 150 }), expect.objectContaining({ id: "item-1", quantidade: 1, valorUnitario: 80 })],
    pagamento: expect.objectContaining({ meios: ["PIX", "BOLETO"] }),
  }));
  view.unmount(); openPage(`/os/${osId}/editar`); await screen.findByText(/OS 12 ·/);
  expect(screen.getByText("R$ 477,00")).toBeInTheDocument(); expect(screen.getByText("PIX, Boleto")).toBeInTheDocument();
  expect(api.get.mock.calls.filter(([url]) => url === `/api/ordens-servico/${osId}`).length).toBeGreaterThanOrEqual(2);
});
test("salvamento bloqueia duplicidade, preserva dados no erro e permite nova tentativa", async () => {
  let rejectRequest;
  api.put.mockImplementationOnce(() => new Promise((_, reject) => { rejectRequest = reject; }));
  await loadEdit(); click("SALVAR ALTERAÇÕES");
  const button = screen.getByRole("button", { name: "SALVANDO..." }); expect(button).toBeDisabled(); fireEvent.click(button);
  expect(api.put).toHaveBeenCalledTimes(1);
  await act(async () => rejectRequest({ response: { status: 400, data: { message: "Confira a negociação" } } }));
  await screen.findByText("Confira a negociação"); expect(screen.getByText("Ana Silva")).toBeInTheDocument();
  click(/^Serviços/); expect(screen.getByLabelText("Valor unitário do item 1")).toHaveValue("75"); expect(screen.getByLabelText("Observação do item 1")).toHaveValue("Preço combinado"); click("Confirmar");
  click("SALVAR ALTERAÇÕES"); await screen.findByText(/Ordem de serviço salva com sucesso/); expect(api.put).toHaveBeenCalledTimes(2);
});
test("resposta oficial prevalece sobre a prévia após salvar", async () => {
  api.put.mockResolvedValueOnce({ data: { ...initial(), valorSubtotal: 151, valorTotal: 149 } });
  await loadEdit(); click("SALVAR ALTERAÇÕES"); await screen.findByText("R$ 149,00");
  expect(screen.getByText(/Subtotal: R\$ 151,00/)).toBeInTheDocument();
});
test.each(["EM_ABERTO", "NAO_APROVADO"])("GET permite editar %s e conserva preço histórico", async (status) => {
  await loadEdit(status); expect(screen.getByRole("button", { name: "SALVAR ALTERAÇÕES" })).toBeEnabled();
  click(/^Serviços/); expect(screen.getByLabelText("Valor unitário do item 1")).toHaveValue("75");
  expect(catalog[0].valorBase).toBe(150);
});
test.each(["EM_EXECUCAO", "A_RECEBER", "PAGO_PARCIAL", "PAGO"])("GET bloqueia edição comercial em %s e permite consultar", async (status) => {
  await loadEdit(status); expect(screen.getByText(/Edição comercial indisponível/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "SALVAR ALTERAÇÕES" })).toBeDisabled(); expect(screen.getByRole("button", { name: /Criar Cliente/ })).toBeDisabled();
  click(/^Serviços/); expect(screen.getByLabelText("Valor unitário do item 1")).toHaveAttribute("readonly"); expect(screen.queryByRole("button", { name: "Confirmar" })).not.toBeInTheDocument();
});
test("404 exibe erro e permite tentar carregar novamente", async () => {
  api.get.mockRejectedValueOnce({ response: { status: 404 } }); openPage(`/os/${osId}/editar`);
  await screen.findByText(/não encontrado/); expect(screen.getByRole("button", { name: "SALVAR ALTERAÇÕES" })).toBeDisabled(); click("Tentar novamente");
  await screen.findByText(/OS 12 ·/);
});
test("saída interna e histórico pedem confirmação; cancelar conserva os dados", async () => {
  const { router } = openPage("/os/novo", ["/pedidos", "/os/novo"]); await selectCustomer(); click("Voltar");
  await screen.findByText("Alterações não salvas"); click("Continuar na OS"); expect(screen.getByText("Ana Silva")).toBeInTheDocument();
  await act(async () => router.navigate(-1)); await screen.findByText("Alterações não salvas"); click("Sair sem salvar");
  await screen.findByText("Listagem de ordens");
});
test("recarregamento é protegido enquanto há alterações", async () => {
  openPage(); await selectCustomer(); const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event); expect(event.defaultPrevented).toBe(true);
});
test("remover todos os meios envia lista vazia no PUT", async () => {
  await loadEdit(); click(/^Meios de pagamento/); fireEvent.click(screen.getByLabelText("PIX")); fireEvent.click(screen.getByLabelText("Cheque")); click("Confirmar"); click("SALVAR ALTERAÇÕES");
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(`/api/ordens-servico/${osId}`, expect.objectContaining({ pagamento: { condicao: "A_VISTA", detalhes: null, meios: [] } })));
});
