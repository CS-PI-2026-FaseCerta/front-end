import React, { useState } from "react";
import {
    useNavigate,
    useParams,
    useLocation,
} from "react-router-dom";

import {
    FaArrowLeft,
    FaChevronDown,
    FaChevronRight,
    FaCreditCard,
    FaPlus,
} from "react-icons/fa";

import CustomerSelectionModal from "./components/CustomerSelectionModal";

import "./ServiceOrderFormPage.css";

const ServiceOrderFormPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = useParams();

    const isEditMode = Boolean(id);

    const [serviceOrder, setServiceOrder] = useState({
        customer: null,
        services: [],
        discount: null,
        paymentCondition: null,
        paymentMethods: [],
    });

    const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);

    const handleBack = () => {
        if (location.key === "default") {
            navigate("/pedidos", { replace: true });
            return;
        }

        navigate(-1);
    };

    const handleCustomerSelect = (customer) => {
        setServiceOrder((current) => ({
            ...current,
            customer,
        }));

        setIsCustomerModalOpen(false);
    };

    return (
        <main className="service-order-form-page">
            <div className="service-order-form-page__card">
                <header className="service-order-form-page__header">
                    <button
                        type="button"
                        className="service-order-form-page__back-button"
                        onClick={handleBack}
                        aria-label="Voltar"
                    >
                        <FaArrowLeft />
                    </button>

                    <h1>Ordem de Serviço</h1>
                </header>

                <div className="service-order-form-page__content">
                    <section className="service-order-section">
                        <div className="service-order-section__heading">
                            <label htmlFor="service-order-type">
                                Tipo da Ordem de Serviço
                            </label>

                            <span className="service-order-section__future-label">
                                Funcionalidade futura
                            </span>
                        </div>

                        <div className="service-order-select-wrapper">
                            <select
                                id="service-order-type"
                                className="service-order-select"
                                disabled
                                value=""
                            >
                                <option value="">
                                    Disponível futuramente
                                </option>
                            </select>

                            <FaChevronDown />
                        </div>
                    </section>

                    <section className="service-order-section">
                        <div className="service-order-section__heading">
                            <h2>Cliente</h2>

                            <button
                                type="button"
                                className="service-order-text-button"
                                disabled
                                title="Cadastro de cliente será integrado em uma próxima etapa"
                            >
                                <FaPlus />
                                Criar Cliente
                            </button>
                        </div>

                        <button
                            type="button"
                            className="service-order-select service-order-select--customer"
                            onClick={() => setIsCustomerModalOpen(true)}
                        >
                            {serviceOrder.customer ? (
                                <div className="service-order-select__selected-customer">
                                    <strong>
                                        {serviceOrder.customer.name}
                                    </strong>

                                    <span>
                                        {serviceOrder.customer.tipo === "PJ"
                                            ? "CNPJ"
                                            : "CPF"}
                                        : {serviceOrder.customer.cpfCnpj || "Não informado"}
                                    </span>
                                </div>
                            ) : (
                                <span className="service-order-select__placeholder">
                                    Selecione um cliente
                                </span>
                            )}

                            <FaChevronDown />
                        </button>
                    </section>

                    <section className="service-order-items">
                        <button
                            type="button"
                            className="service-order-item-row"
                            disabled
                            title="Adição de serviços será implementada posteriormente"
                        >
                            <div className="service-order-item-row__description">
                                <strong>Serviços</strong>
                                <span>Nenhum serviço adicionado</span>
                            </div>

                            <div className="service-order-item-row__action">
                                <span>Adicionar</span>
                                <FaChevronRight />
                            </div>
                        </button>

                        <div className="service-order-item-row service-order-item-row--disabled">
                            <div className="service-order-item-row__description">
                                <strong>Material</strong>
                                <span>Funcionalidade futura</span>
                            </div>

                            <FaPlus />
                        </div>

                        <button
                            type="button"
                            className="service-order-item-row"
                            disabled
                            title="Aplicação de desconto será implementada posteriormente"
                        >
                            <div className="service-order-item-row__description">
                                <strong>Desconto</strong>
                                <span>Nenhum desconto aplicado</span>
                            </div>

                            <FaPlus />
                        </button>
                    </section>

                    <section className="service-order-total">
                        <strong>Total</strong>
                        <span>R$ 0,00</span>
                    </section>

                    <section className="service-order-details">
                        <h2>Detalhes</h2>

                        <div className="service-order-items">
                            <button
                                type="button"
                                className="service-order-item-row"
                                disabled
                                title="Configuração de condições de pagamento será implementada posteriormente"
                            >
                                <div className="service-order-item-row__description">
                                    <strong>Condições de pagamento</strong>
                                    <span>Não definidas</span>
                                </div>

                                <FaPlus />
                            </button>

                            <button
                                type="button"
                                className="service-order-item-row"
                                disabled
                                title="Seleção de meios de pagamento será implementada posteriormente"
                            >
                                <div className="service-order-item-row__description">
                                    <strong>Meios de pagamento</strong>
                                    <span>Nenhum meio selecionado</span>
                                </div>

                                <FaChevronRight />
                            </button>

                            <div className="service-order-item-row service-order-item-row--disabled">
                                <div className="service-order-item-row__description">
                                    <strong>Equipamentos Utilizados</strong>
                                    <span>Funcionalidade futura</span>
                                </div>

                                <FaChevronRight />
                            </div>
                        </div>
                    </section>

                    <footer className="service-order-form-page__footer">
                        <button
                            type="button"
                            className="service-order-save-button"
                            disabled={!serviceOrder.customer || serviceOrder.services.length === 0}
                        >
                            {isEditMode
                                ? "SALVAR ALTERAÇÕES"
                                : "SALVAR ORDEM DE SERVIÇO"}
                        </button>
                    </footer>
                </div>
            </div>

            <CustomerSelectionModal
                isOpen={isCustomerModalOpen}
                onClose={() => setIsCustomerModalOpen(false)}
                onSelect={handleCustomerSelect}
            />
        </main>
    );
};

export default ServiceOrderFormPage;
