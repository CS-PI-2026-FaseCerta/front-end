import React, { useState } from "react";
import OrderModal from "./OrderModal";
import { formatMoney, validateDiscount } from "../serviceOrderModel";

export default function DiscountModal({ value, subtotal, onClose, onConfirm, readOnly }) {
  const [type, setType] = useState(value?.type || "");
  const [amount, setAmount] = useState(value?.value || "");
  const [error, setError] = useState("");
  return <OrderModal title="Desconto da OS" onClose={onClose} readOnly={readOnly} error={error} onConfirm={() => {
    const discount = type ? { type, value: amount } : null;
    const message = validateDiscount(discount, subtotal); setError(message); if (!message) onConfirm(discount);
  }}>
    <p>Subtotal dos serviços: {formatMoney(subtotal)}</p>
    <label>Tipo de desconto<select value={type} disabled={readOnly} onChange={(event) => setType(event.target.value)}>
      <option value="">Sem desconto</option><option value="PERCENTUAL">Percentual</option><option value="VALOR">Valor fixo</option>
    </select></label>
    {type && <label>{type === "PERCENTUAL" ? "Percentual (%)" : "Valor do desconto (R$)"}<input inputMode="decimal" value={amount} readOnly={readOnly} onChange={(event) => setAmount(event.target.value)} /></label>}
  </OrderModal>;
}
