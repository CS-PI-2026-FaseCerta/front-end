import React, { useState } from "react";
import OrderModal from "./OrderModal";
import { formatMoney, validatePayment } from "../serviceOrderModel";

export default function PaymentConditionModal({ value, methods, total, onClose, onConfirm, readOnly }) {
  const [draft, setDraft] = useState(() => value ? { ...value } : { condition: "", entry: "", installments: "", description: "", details: "" });
  const [error, setError] = useState("");
  const update = (field, value) => setDraft((current) => ({ ...current, [field]: value }));
  return <OrderModal title="Condições de pagamento" onClose={onClose} readOnly={readOnly} error={error} onConfirm={() => {
    const payment = draft.condition ? draft.condition === "A_VISTA" ? { condition: "A_VISTA", details: draft.details } : draft : null;
    const message = validatePayment(payment, methods, total); setError(message); if (!message) onConfirm(payment);
  }}>
    <p>Total atual: {formatMoney(total)}</p>
    <label>Condição<select value={draft.condition} disabled={readOnly} onChange={(event) => update("condition", event.target.value)}>
      <option value="">Não definida</option><option value="A_VISTA">À vista</option><option value="PARCELADO">Parcelado</option>
    </select></label>
    {draft.condition === "PARCELADO" && <>
      <div className="order-modal__columns">
        <label>Valor de entrada (R$)<input inputMode="decimal" value={draft.entry} readOnly={readOnly} onChange={(event) => update("entry", event.target.value)} /></label>
        <label>Quantidade de parcelas<input inputMode="numeric" value={draft.installments} readOnly={readOnly} onChange={(event) => update("installments", event.target.value)} /></label>
      </div>
      <label>Descrição do parcelamento<textarea value={draft.description} readOnly={readOnly} onChange={(event) => update("description", event.target.value)} /></label>
    </>}
    {draft.condition && <label>Detalhes adicionais<textarea value={draft.details || ""} readOnly={readOnly} onChange={(event) => update("details", event.target.value)} /></label>}
  </OrderModal>;
}
