import React, { useState } from "react";
import OrderModal from "./OrderModal";
import { PAYMENT_METHODS } from "../serviceOrderModel";

export default function PaymentMethodsModal({ value, onClose, onConfirm, readOnly }) {
  const [methods, setMethods] = useState(() => [...new Set(value)]);
  return <OrderModal title="Meios de pagamento" onClose={onClose} readOnly={readOnly} onConfirm={() => onConfirm(methods)}>
    <p className="order-modal__hint">Selecione os meios aceitos. Esta seleção não registra pagamentos realizados.</p>
    <div className="order-modal__methods">{Object.entries(PAYMENT_METHODS).map(([method, label]) =>
      <label className="order-modal__checkbox" key={method}><input type="checkbox" checked={methods.includes(method)} disabled={readOnly} onChange={(event) => {
        setMethods((current) => event.target.checked ? [...new Set([...current, method])] : current.filter((item) => item !== method));
      }} />{label}</label>
    )}</div>
  </OrderModal>;
}
