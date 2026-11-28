import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    FaPen,
    FaClipboardList,
    FaPlus,
} from "react-icons/fa";

import GenericListPage from "../../../global/components/lists/GenericListPage";
import serviceOrdersService from "../../../services/serviceOrders/serviceOrdersService";
import { formatMoney, moneyCents, getOrderError, STATUS_LABELS } from "../serviceorder/serviceOrderModel";
import { ordersColumns } from "./Orders.columns";
import { ordersFilters } from "./Orders.filters";

const OrdersListPage = () => {
    const navigate = useNavigate();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [total, setTotal] = useState(0);
    const [query, setQuery] = useState({ page: 1, pageSize: 10, searchTerm: "", status: "" });
    const [retry, setRetry] = useState(0);
    const onQueryChange = useCallback(({ page, pageSize, searchTerm, filters }) => {
        setQuery((old) => {
            const next = { page, pageSize, searchTerm, status: filters.status || "" };
            return JSON.stringify(old) === JSON.stringify(next) ? old : next;
        });
    }, []);
    useEffect(() => {
        let active = true;
        setLoading(true);
        const timer = setTimeout(async () => {
            try {
                if (query.searchTerm && !/^\d+$/.test(query.searchTerm.trim())) {
                    if (active) { setItems([]); setTotal(0); setError("Pesquise pelo número da OS."); }
                    return;
                }
                const response = await serviceOrdersService.listServiceOrders({
                    page: query.page, limit: query.pageSize, numeroOs: query.searchTerm.trim(), status: query.status,
                });
                if (active) {
                    setItems(response.items.map((order) => ({ id: order.id, numero: order.numeroOs,
                        cliente: order.clienteNome, dataAbertura: order.createdAt?.slice(0, 10),
                        status: { label: STATUS_LABELS[order.status] || order.status, variant: "info" },
                        responsavel: "—", valor: formatMoney(moneyCents(order.valorTotal)),
                    })));
                    setTotal(response.total); setError("");
                }
            } catch (failure) { if (active) setError(getOrderError(failure)); }
            finally { if (active) setLoading(false); }
        }, query.searchTerm ? 350 : 0);
        return () => { active = false; clearTimeout(timer); };
    }, [query, retry]);

    const handleEdit = (order) => {
        navigate(`/os/${order.id}/editar`);
    };

    return (
        <GenericListPage
            title="Ordens de Serviço"
            description="Gerencie e acompanhe todas as ordens de serviço em tempo real."
            columns={ordersColumns.map((column) => ({ ...column, sortable: false }))}
            data={items}
            loading={loading}
            error={error ? { message: error } : null}
            onRetry={() => setRetry((n) => n + 1)}
            clientSide={false}
            totalItems={total}
            onQueryChange={onQueryChange}
            search={{ placeholder: "Buscar pelo número da OS" }}
            filters={ordersFilters}
            actions={[
                {
                    key: "nova-os",
                    label: "Nova OS",
                    icon: FaPlus,
                    href: "/os/novo",
                    variant: "primary",
                },
            ]}
            rowActions={[
                {
                    key: "visualizar",
                    title: "Editar",
                    icon: FaPen,
                    iconOnly: true,
                    onClick: handleEdit,
                    variant: "ghost",
                },
            ]}
            emptyState={{
                icon: FaClipboardList,
                title: "Nenhuma ordem de serviço encontrada",
                description:
                    "Use filtros, busca ou crie uma nova OS para começar a alimentar a listagem.",
                actionLabel: "Criar nova OS",
                actionHref: "/os/novo",
            }}
        />
    );
};

export default OrdersListPage;
