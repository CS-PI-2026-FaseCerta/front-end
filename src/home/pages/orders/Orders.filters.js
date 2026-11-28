import { STATUS_LABELS } from "../serviceorder/serviceOrderModel";

export const ordersFilters = [{
    key: "status", label: "Status", type: "select", placeholder: "Todos os status", defaultValue: "",
    options: Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
}];
