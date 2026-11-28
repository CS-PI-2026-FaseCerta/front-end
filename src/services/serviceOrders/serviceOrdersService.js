import BaseService from "../BaseService";

class ServiceOrdersService extends BaseService {
    constructor() {
        super("/api/ordens-servico");
    }

    async createServiceOrder(data) {
        const response = await this.api.post(this.endPoint, data);
        return response.data;
    }

    async listServiceOrders({ page = 1, limit = 10, numeroOs, status } = {}) {
        const response = await this.api.get(this.endPoint, {
            params: { page, limit, ...(numeroOs ? { numeroOs } : {}), ...(status ? { status } : {}) },
        });
        return response.data;
    }

    async getServiceOrderById(id) {
        const response = await this.api.get(`${this.endPoint}/${id}`);
        return response.data;
    }

    async updateServiceOrder(id, data) {
        const response = await this.api.put(`${this.endPoint}/${id}`, data);
        return response.data;
    }
}

const serviceOrdersService = new ServiceOrdersService();

export default serviceOrdersService;
