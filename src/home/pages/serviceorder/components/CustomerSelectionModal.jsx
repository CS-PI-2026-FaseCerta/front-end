import React, { useEffect, useRef, useState } from "react";
import { FaSearch, FaUser, FaRedo } from "react-icons/fa";

import Modal from "../../../../global/components/modal/Modal.jsx";
import customersService from "../../../../services/customers/customersService";
import { getCustomerErrorMessage } from "../../../../services/customers/customerErrors";

import "./CustomerSelectionModal.css";

const CustomerSelectionModal = ({
    isOpen,
    onClose,
    onSelect,
}) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [customers, setCustomers] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    const requestId = useRef(0);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const currentRequestId = ++requestId.current;

        const delay = searchTerm.trim() ? 350 : 0;

        const timeoutId = window.setTimeout(async () => {
            setIsLoading(true);
            setError("");

            try {
                const result = await customersService.listCustomers({
                    page: 1,
                    limit: 10,
                    ...customersService.buildSearchParams(searchTerm),
                });

                if (currentRequestId !== requestId.current) {
                    return;
                }

                setCustomers(result?.items ?? []);
            } catch (requestError) {
                if (currentRequestId !== requestId.current) {
                    return;
                }

                setCustomers([]);

                setError(
                    getCustomerErrorMessage(
                        requestError,
                        "Não foi possível consultar os clientes."
                    )
                );
            } finally {
                if (currentRequestId === requestId.current) {
                    setIsLoading(false);
                }
            }
        }, delay);

        return () => {
            window.clearTimeout(timeoutId);
            requestId.current += 1;
        };
    }, [isOpen, searchTerm, retryCount]);

    useEffect(() => {
        if (!isOpen) {
            setSearchTerm("");
            setCustomers([]);
            setError("");
            setIsLoading(false);
        }
    }, [isOpen]);

    const handleSelect = (customer) => {
        onSelect(customer);
    };

    const handleRetry = () => {
        setRetryCount((current) => current + 1);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            ariaLabel="Selecionar Cliente"
        >
            <div className="customer-selection-modal">
                <header className="customer-selection-modal__header">
                    <div className="customer-selection-modal__icon">
                        <FaUser />
                    </div>

                    <div>
                        <h2>Selecionar Cliente</h2>

                        <p>
                            Pesquise pelo nome, CPF ou CNPJ do cliente.
                        </p>
                    </div>
                </header>

                <div className="customer-selection-modal__search">
                    <FaSearch />

                    <input
                        type="search"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Buscar por nome ou CPF/CNPJ..."
                        aria-label="Buscar cliente por nome, CPF ou CNPJ"
                        autoFocus
                    />
                </div>

                <div className="customer-selection-modal__results">
                    {isLoading && (
                        <div className="customer-selection-modal__message">
                            Carregando clientes...
                        </div>
                    )}

                    {!isLoading && error && (
                        <div
                            className="customer-selection-modal__error"
                            role="alert"
                        >
                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={handleRetry}
                            >
                                <FaRedo />
                                Tentar novamente
                            </button>
                        </div>
                    )}

                    {!isLoading && !error && customers.length === 0 && (
                        <div className="customer-selection-modal__message">
                            {searchTerm.trim()
                                ? "Nenhum cliente encontrado para essa pesquisa."
                                : "Não existem clientes disponíveis."}
                        </div>
                    )}

                    {!isLoading && !error && customers.length > 0 && (
                        <div className="customer-selection-modal__list">
                            {customers.map((customer) => (
                                <button
                                    key={customer.id}
                                    type="button"
                                    className="customer-selection-modal__customer"
                                    onClick={() => handleSelect(customer)}
                                >
                                    <div className="customer-selection-modal__customer-icon">
                                        <FaUser />
                                    </div>

                                    <div className="customer-selection-modal__customer-info">
                                        <strong>
                                            {customer.name || "Cliente sem nome"}
                                        </strong>

                                        <span>
                                            {customer.tipo === "PJ"
                                                ? "CNPJ"
                                                : "CPF"}
                                            : {customer.cpfCnpj || "Não informado"}
                                        </span>

                                        {customer.telefone && (
                                            <span>
                                                Telefone: {customer.telefone}
                                            </span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <footer className="customer-selection-modal__footer">
                    <span>
                        {customers.length} resultado(s) nesta página
                    </span>

                    <button
                        type="button"
                        onClick={onClose}
                    >
                        Cancelar
                    </button>
                </footer>
            </div>
        </Modal>
    );
};

export default CustomerSelectionModal;
