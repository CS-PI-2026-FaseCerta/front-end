import { useCallback, useEffect, useRef, useState } from "react";
import serviceOrdersService from "../../../services/serviceOrders/serviceOrdersService";
import customersService from "../../../services/customers/customersService";
import servicosService from "../../../services/servicos/servicosService";
import { canEditOrder, emptyOrder, getOrderError, mapOrderFromApi, mapOrderToApi, validateOrder } from "./serviceOrderModel";

const fingerprint = (order) => JSON.stringify({
  customer: order.customer?.id, services: order.services.map(({ name, ...item }) => item),
  discount: order.discount, paymentCondition: order.paymentCondition, paymentMethods: order.paymentMethods,
});
async function enrichOrder(order) {
  const ids = [...new Set(order.services.map((item) => item.serviceId))];
  const [customer, ...services] = await Promise.allSettled([
    customersService.getCustomerById(order.customer.id), ...ids.map((id) => servicosService.getServiceById(id)),
  ]);
  return { ...order,
    customer: customer.status === "fulfilled" ? { ...order.customer, ...customer.value } : order.customer,
    // Enrichment supplies names only; current catalog prices never replace historical prices.
    services: order.services.map((item) => ({ ...item, name: services[ids.indexOf(item.serviceId)]?.value?.nome || item.name })),
  };
}

export default function useServiceOrder(id) {
  const [order, setOrder] = useState(emptyOrder);
  const [baseline, setBaseline] = useState(() => fingerprint(emptyOrder()));
  const [loading, setLoading] = useState(Boolean(id));
  const [loadedId, setLoadedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [retry, setRetry] = useState(0);
  const saveLock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    setError(""); setLoadError(""); setSuccess("");
    if (!id) {
      const initial = emptyOrder(); setOrder(initial); setBaseline(fingerprint(initial)); setLoadedId(null); setLoading(false);
      return;
    }
    setLoading(true);
    (async () => {
      try {
        const data = await serviceOrdersService.getServiceOrderById(id);
        const loaded = await enrichOrder(mapOrderFromApi(data));
        if (active) { setOrder(loaded); setBaseline(fingerprint(loaded)); setLoadedId(id); }
      } catch (failure) { if (active) setLoadError(getOrderError(failure)); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [id, retry]);
  const editable = !id || (loadedId === id && canEditOrder(order.status));
  const updateSegment = useCallback((segment, value) => {
    if (saveLock.current) return;
    setOrder((current) => ({ ...current, [segment]: value,
      official: ["services", "discount"].includes(segment) ? null : current.official }));
    setError(""); setSuccess("");
  }, []);
  const save = async () => {
    if (saveLock.current || loading || loadError || !editable || validateOrder(order).length) return null;
    saveLock.current = true; setSaving(true); setError(""); setSuccess("");
    try {
      const payload = mapOrderToApi(order, Boolean(id));
      const data = id ? await serviceOrdersService.updateServiceOrder(id, payload) : await serviceOrdersService.createServiceOrder(payload);
      const saved = mapOrderFromApi(data, order);
      if (mounted.current) {
        setOrder(saved); setBaseline(fingerprint(saved)); setLoadedId(saved.id);
        setSuccess("Ordem de serviço salva com sucesso. Valores confirmados pelo servidor.");
      }
      return saved.id;
    } catch (failure) { if (mounted.current) setError(getOrderError(failure)); return null; }
    finally { saveLock.current = false; if (mounted.current) setSaving(false); }
  };
  return { order, loading, saving, error, loadError, success, editable,
    dirty: fingerprint(order) !== baseline, updateSegment, save,
    reload: () => setRetry((current) => current + 1),
  };
}
