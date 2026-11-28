import React, { useEffect, useRef, useState } from "react";
import servicosService from "../../../../services/servicos/servicosService";
import { getServiceErrorMessage } from "../../../../services/servicos/servicosErrors";
import { formatMoney, moneyCents, previewOrder, validateItems } from "../serviceOrderModel";
import OrderModal from "./OrderModal";

export default function ServicesModal({ value, onClose, onConfirm, readOnly = false }) {
  const [items, setItems] = useState(() => value.map((item) => ({ ...item })));
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [catalog, setCatalog] = useState({ items: [], totalItems: 0 });
  const [loading, setLoading] = useState(!readOnly);
  const [adding, setAdding] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const alive = useRef(true);
  const addingRef = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (readOnly) return;
    let active = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      setRequestError("");
      try {
        const result = await servicosService.listServices({ page, limit: 10, nome: search });
        if (active) setCatalog(result);
      } catch (failure) {
        if (active) { setCatalog({ items: [], totalItems: 0 }); setRequestError(getServiceErrorMessage(failure)); }
      } finally { if (active) setLoading(false); }
    }, search.trim() ? 350 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [search, page, retry, readOnly]);
  const add = async (service) => {
    if (addingRef.current) return;
    addingRef.current = true;
    setAdding(true); setError("");
    try {
      // The list price is formatted. Only the detail's raw price may enter calculations.
      const detail = await servicosService.getServiceById(service.id);
      if (!detail.id || moneyCents(detail.valor_base) === null) throw new Error("invalid-price");
      if (alive.current) setItems((current) => [...current, {
        serviceId: detail.id, name: detail.nome, quantity: "1", unitPrice: String(detail.valor_base), observation: "",
      }]);
    } catch (failure) {
      if (alive.current) setError(failure.message === "invalid-price" ? "O serviço não possui um valor-base válido." : getServiceErrorMessage(failure));
    } finally { addingRef.current = false; if (alive.current) setAdding(false); }
  };
  const update = (index, field, newValue) => {
    setItems((current) => current.map((item, position) => position === index ? { ...item, [field]: newValue } : item));
    setError("");
  };
  return <OrderModal title="Serviços da OS" onClose={onClose} readOnly={readOnly} error={error}
    onConfirm={() => { if (addingRef.current) return; const message = validateItems(items); setError(message); if (!message) onConfirm(items); }}>
    {!readOnly && <>
      <label>Pesquisar serviços<input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
      {loading ? <p role="status">Carregando serviços...</p> : requestError ? <div role="alert">{requestError} <button type="button" onClick={() => setRetry((n) => n + 1)}>Tentar novamente</button></div> : <>
        <div className="order-modal__catalog">
          {catalog.items.map((service) => <button type="button" key={service.id} disabled={adding} onClick={() => add(service)}>
            <strong>Adicionar {service.nome}</strong><span>{service.categoria} · Valor-base: {service.valor_base}</span>
          </button>)}
          {!catalog.items.length && <p>Nenhum serviço encontrado.</p>}
        </div>
        <div className="order-modal__paging">
          <button type="button" disabled={page === 1} onClick={() => setPage((n) => n - 1)}>Anterior</button>
          <span>Página {page}</span>
          <button type="button" disabled={page * 10 >= catalog.totalItems} onClick={() => setPage((n) => n + 1)}>Próxima</button>
        </div>
      </>}
      {adding && <p role="status">Consultando valor-base...</p>}
    </>}
    <h3>Itens adicionados ({items.length})</h3>
    {items.map((item, index) => <section className="order-modal__item" key={item.id || index} aria-label={`Item ${index + 1}`}>
      <h3>{item.name}</h3>
      <div className="order-modal__columns">
        <label>Quantidade do item {index + 1}<input inputMode="numeric" value={item.quantity} maxLength={15} readOnly={readOnly} onChange={(event) => update(index, "quantity", event.target.value)} /></label>
        <label>Valor unitário do item {index + 1}<input inputMode="decimal" value={item.unitPrice} readOnly={readOnly} onChange={(event) => update(index, "unitPrice", event.target.value)} /></label>
      </div>
      <label>Observação do item {index + 1}<textarea value={item.observation} maxLength={5000} readOnly={readOnly} onChange={(event) => update(index, "observation", event.target.value)} /></label>
      {!readOnly && <button type="button" onClick={() => { setItems((current) => current.filter((_, position) => position !== index)); setError(""); }}>Remover item {index + 1}</button>}
    </section>)}
    <p>Subtotal: <strong>{formatMoney(previewOrder({ services: items }).subtotal)}</strong></p>
  </OrderModal>;
}
