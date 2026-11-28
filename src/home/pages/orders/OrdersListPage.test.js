import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import api from "../../../config/axiosConfig";
import OrdersListPage from "./OrdersListPage";

jest.mock("../../../config/axiosConfig", () => ({ __esModule: true, default: { get: jest.fn() } }));
const id = "6e0d9c1f-94c8-4db6-98d3-962f9a26f488";
const response = { data: { items: [{ id, numeroOs: 12, clienteNome: "Ana Real", createdAt: "2026-11-27T10:00:00", status: "EM_ABERTO", valorTotal: 150 }], total: 1 } };
const openList = () => {
  const router = createMemoryRouter([{ path: "/pedidos", element: <OrdersListPage /> }, { path: "/os/:id/editar", element: <h1>Edição com UUID real</h1> }], { initialEntries: ["/pedidos"] });
  render(<RouterProvider router={router} />); return router;
};
test("listagem usa API e navega com o UUID persistido", async () => {
  api.get.mockResolvedValue(response); const router = openList(); await screen.findByText("Ana Real");
  expect(api.get).toHaveBeenCalledWith("/api/ordens-servico", { params: { page: 1, limit: 10 } });
  fireEvent.click(screen.getByRole("button", { name: "Editar" })); await screen.findByText("Edição com UUID real");
  expect(router.state.location.pathname).toBe(`/os/${id}/editar`);
});
test("pesquisa mantém controles quando não há resultados e permite corrigir busca", async () => {
  api.get.mockResolvedValue(response); openList(); await screen.findByText("Ana Real");
  api.get.mockResolvedValue({ data: { items: [], total: 0 } });
  fireEvent.change(screen.getByPlaceholderText("Buscar pelo número da OS"), { target: { value: "999" } });
  await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/ordens-servico", { params: { page: 1, limit: 10, numeroOs: "999" } }));
  expect(screen.getByPlaceholderText("Buscar pelo número da OS")).toHaveValue("999");
  fireEvent.change(screen.getByPlaceholderText("Buscar pelo número da OS"), { target: { value: "abc" } });
  await screen.findByText("Pesquise pelo número da OS.");
  expect(screen.getByPlaceholderText("Buscar pelo número da OS")).toHaveValue("abc");
});
