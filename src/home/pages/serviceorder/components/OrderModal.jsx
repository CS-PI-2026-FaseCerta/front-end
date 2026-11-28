import React from "react";
import Modal from "../../../../global/components/modal/Modal";
import "./OrderModal.css";

export default function OrderModal({ title, onClose, onConfirm, error, readOnly = false, children }) {
  return <Modal isOpen onClose={onClose} ariaLabel={title}>
    <form className="order-modal" onSubmit={(event) => { event.preventDefault(); onConfirm?.(); }} noValidate>
      <h2>{title}</h2>
      {children}
      {error && <p className="order-modal__error" role="alert">{error}</p>}
      <footer className="order-modal__actions">
        <button type="button" onClick={onClose}>{readOnly ? "Fechar detalhes" : "Cancelar"}</button>
        {!readOnly && <button type="submit" className="order-modal__primary">Confirmar</button>}
      </footer>
    </form>
  </Modal>;
}
