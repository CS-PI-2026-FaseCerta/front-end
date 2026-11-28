import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import Modal from "./Modal";

jest.mock("focus-trap-react", () => ({ __esModule: true, default: ({ children }) => children }));

test("modal fechado não libera rolagem de outro modal aberto", () => {
  const { unmount } = render(<><Modal isOpen onClose={() => {}}>Aberto</Modal><Modal isOpen={false}>Fechado</Modal></>);
  expect(document.body.style.overflow).toBe("hidden"); unmount(); expect(document.body.style.overflow).toBe("");
});
test("mantém bloqueio enquanto outro modal continua aberto", () => {
  const view = render(<><Modal isOpen onClose={() => {}}>Primeiro</Modal><Modal isOpen onClose={() => {}}>Segundo</Modal></>);
  view.rerender(<><Modal isOpen={false}>Primeiro</Modal><Modal isOpen onClose={() => {}}>Segundo</Modal></>);
  expect(document.body.style.overflow).toBe("hidden");
});
test("Escape fecha somente o último modal e fornece nome acessível", () => {
  const first = jest.fn(); const second = jest.fn();
  render(<><Modal isOpen onClose={first}>Primeiro</Modal><Modal isOpen onClose={second} ariaLabel="Detalhes">Segundo</Modal></>);
  expect(screen.getByRole("dialog", { name: "Detalhes" })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "Escape" }); expect(second).toHaveBeenCalledTimes(1); expect(first).not.toHaveBeenCalled();
});
test("desabilita fechar enquanto a operação não pode ser interrompida", () => {
  render(<Modal isOpen>Salvando</Modal>); expect(screen.getByRole("button", { name: "Fechar" })).toBeDisabled();
});
