import React, { useRef, useState } from "react";
import {
    useNavigate,
    useParams,
    useLocation,
} from "react-router-dom";

import {
    FaArrowLeft,
    FaChevronDown,
    FaChevronRight,
    FaPlus,
} from "react-icons/fa";

import CustomerSelectionModal from "./components/CustomerSelectionModal";
import RegisterCustomerModal from "../../../form/pages/registercustomer/RegisterCustomerModal";
import ServicesModal from "./components/ServicesModal";
import DiscountModal from "./components/DiscountModal";
import PaymentConditionModal from "./components/PaymentConditionModal";
import PaymentMethodsModal from "./components/PaymentMethodsModal";
import Modal from "../../../global/components/modal/Modal";
import useServiceOrder from "./useServiceOrder";
import useOrderExitGuard from "./useOrderExitGuard";
import { formatMoney, moneyCents, previewOrder, validateOrder, STATUS_LABELS, PAYMENT_METHODS } from "./serviceOrderModel";

import "./ServiceOrderFormPage.css";

const ServiceOrderFormPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = useParams();

    const isEditMode = Boolean(id);

    const { order: serviceOrder, loading, saving, error, loadError, success, editable,
        dirty, updateSegment, save, reload } = useServiceOrder(id);
    const [activeModal, setActiveModal] = useState(null);
    const allowNavigation = useRef(false);
    const blocker = useOrderExitGuard(dirty || saving, allowNavigation);
    const readOnly = !editable;
    const unavailable = loading || saving || Boolean(loadError);
    const preview = previewOrder(serviceOrder);
    const financial = serviceOrder.official || preview;
    const validationErrors = validateOrder(serviceOrder);
    const confirm = (segment) => (value) => { updateSegment(segment, value); setActiveModal(null); };
    const handleBack = () => {
        if (location.key === "default") navigate("/pedidos", { replace: true });
        else navigate(-1);
    };
    const handleSave = async () => {
        const savedId = await save();
        if (savedId && !isEditMode) {
            allowNavigation.current = true;
            navigate('/os/' + savedId + '/editar', { replace: true, state: { orderSaved: true } });
        }
    };
    const handleCustomerCreated = (customer) => {
        if (customer?.id) updateSegment("customer", customer);
        else setActiveModal("customer");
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

                <div className="service-order-form-page__content" aria-busy={loading || saving}>
                    {loading && <p role="status">Carregando ordem de serviço...</p>}
                    {loadError && <div role="alert" className="service-order-feedback--error"><p>{loadError}</p><button type="button" onClick={reload}>Tentar novamente</button></div>}
                    {!loading && !loadError && isEditMode && <p>OS {serviceOrder.numeroOs} · {STATUS_LABELS[serviceOrder.status] || serviceOrder.status}</p>}
                    {!loading && !loadError && readOnly && <p role="status">Edição comercial indisponível para o status atual. Os detalhes estão disponíveis para consulta.</p>}
                    {(success || location.state?.orderSaved) && !dirty && !loading && !loadError && <p role="status">{success || "Ordem de serviço salva com sucesso."}</p>}
                    {error && <p role="alert" className="service-order-feedback--error">{error}</p>}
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
                                disabled={unavailable || readOnly}
                                onClick={() => setActiveModal("createCustomer")}
                            >
                                <FaPlus />
                                Criar Cliente
                            </button>
                        </div>

                        <button
                            type="button"
                            className="service-order-select service-order-select--customer"
                            onClick={() => setActiveModal("customer")}
                            disabled={unavailable || readOnly}
                        >
                            {serviceOrder.customer ? (
                                <div className="service-order-select__selected-customer">
                                    <strong>
                                        {serviceOrder.customer.name}
                                    </strong>

                                    <span>
                                        {serviceOrder.customer.tipo === "PJ" ? "CNPJ" : serviceOrder.customer.tipo === "PF" ? "CPF" : "Documento"}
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
                            disabled={unavailable}
                            onClick={() => setActiveModal("services")}
                        >
                            <div className="service-order-item-row__description">
                                <strong>Serviços</strong>
                                <span>{serviceOrder.services.length ? serviceOrder.services.length + " serviço(s) · Subtotal: " + formatMoney(financial.subtotal) : "Nenhum serviço adicionado"}</span>
                            </div>

                            <div className="service-order-item-row__action">
                                <span>{readOnly ? "Consultar" : serviceOrder.services.length ? "Editar" : "Adicionar"}</span>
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
                            disabled={unavailable}
                            onClick={() => setActiveModal("discount")}
                        >
                            <div className="service-order-item-row__description">
                                <strong>Desconto</strong>
                                <span>{serviceOrder.discount ? (serviceOrder.discount.type === "PERCENTUAL" ? serviceOrder.discount.value + "% · " : "") + formatMoney(financial.discount) : "Nenhum desconto aplicado"}</span>
                            </div>

                            <FaPlus />
                        </button>
                    </section>

                    <section className="service-order-total">
                        <strong>Total</strong>
                        <span aria-live="polite">{formatMoney(financial.total)}</span>
                    </section>

                    <p className="service-order-financial-note">{serviceOrder.official ? "Valores confirmados pelo servidor." : "Prévia dos valores. O valor definitivo será confirmado ao salvar."}</p>

                    <section className="service-order-details">
                        <h2>Detalhes</h2>

                        <div className="service-order-items">
                            <button
                                type="button"
                                className="service-order-item-row"
                                disabled={unavailable}
                                onClick={() => setActiveModal("condition")}
                            >
                                <div className="service-order-item-row__description">
                                    <strong>Condições de pagamento</strong>
                                    <span>{serviceOrder.paymentCondition?.condition === "PARCELADO" ? "Parcelado em " + serviceOrder.paymentCondition.installments + " vez(es) · Entrada: " + formatMoney(moneyCents(serviceOrder.paymentCondition.entry || 0)) : serviceOrder.paymentCondition?.condition === "A_VISTA" ? "À vista" : "Não definidas"}</span>
                                </div>

                                <FaPlus />
                            </button>

                            <button
                                type="button"
                                className="service-order-item-row"
                                disabled={unavailable}
                                onClick={() => setActiveModal("methods")}
                            >
                                <div className="service-order-item-row__description">
                                    <strong>Meios de pagamento</strong>
                                    <span>{serviceOrder.paymentMethods.map((method) => PAYMENT_METHODS[method] || method).join(", ") || "Nenhum meio selecionado"}</span>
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

                    {!loading && !loadError && editable && validationErrors.length > 0 && <ul className="service-order-validation" aria-label="Dados pendentes">{validationErrors.map((message) => <li key={message}>{message}</li>)}</ul>}
                    <footer className="service-order-form-page__footer">
                        <button
                            type="button"
                            className="service-order-save-button"
                            disabled={unavailable || readOnly || validationErrors.length > 0}
                            onClick={handleSave}
                        >
                            {saving ? "SALVANDO..." : isEditMode ? "SALVAR ALTERAÇÕES" : "SALVAR ORDEM DE SERVIÇO"}
                        </button>
                    </footer>
                </div>
            </div>

            {activeModal === "customer" && <CustomerSelectionModal isOpen onClose={() => setActiveModal(null)} onSelect={confirm("customer")} />}
            {activeModal === "createCustomer" && <RegisterCustomerModal isOpen
                onClose={() => setActiveModal((current) => current === "createCustomer" ? null : current)}
                onSuccessCallback={handleCustomerCreated} />}
            {activeModal === "services" && <ServicesModal value={serviceOrder.services} onClose={() => setActiveModal(null)} onConfirm={confirm("services")} readOnly={readOnly} />}
            {activeModal === "discount" && <DiscountModal value={serviceOrder.discount} subtotal={preview.subtotal} onClose={() => setActiveModal(null)} onConfirm={confirm("discount")} readOnly={readOnly} />}
            {activeModal === "condition" && <PaymentConditionModal value={serviceOrder.paymentCondition} methods={serviceOrder.paymentMethods} total={preview.total} onClose={() => setActiveModal(null)} onConfirm={confirm("paymentCondition")} readOnly={readOnly} />}
            {activeModal === "methods" && <PaymentMethodsModal value={serviceOrder.paymentMethods} onClose={() => setActiveModal(null)} onConfirm={confirm("paymentMethods")} readOnly={readOnly} />}
            {blocker.state === "blocked" && <Modal isOpen onClose={() => blocker.reset()} ariaLabel="Alterações não salvas">
                <div className="order-modal"><h2>{saving ? "Salvamento em andamento" : "Alterações não salvas"}</h2>
                    <p>{saving ? "Aguarde a conclusão do salvamento antes de sair." : "Deseja sair e descartar as alterações não salvas desta OS?"}</p>
                    <div className="order-modal__actions"><button type="button" onClick={() => blocker.reset()}>Continuar na OS</button>
                    {!saving && <button type="button" onClick={() => blocker.proceed()}>Sair sem salvar</button>}</div>
                </div>
            </Modal>}
        </main>
    );
};

export default ServiceOrderFormPage;
