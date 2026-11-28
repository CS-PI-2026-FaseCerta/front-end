import React, { useEffect, useRef } from "react";
import { FaTimes } from "react-icons/fa";
import FocusTrap from "focus-trap-react";
import "./Modal.css";

const openModals = new Set();
let originalOverflow = "";

export default function Modal({ isOpen, onClose, children, ariaLabel }) {
  const modalId = useRef(Symbol("modal"));
  useEffect(() => {
    if (!isOpen) return;
    const currentId = modalId.current;
    if (!openModals.size) originalOverflow = document.body.style.overflow;
    openModals.add(currentId);
    document.body.style.overflow = "hidden";
    return () => {
      openModals.delete(currentId);
      if (!openModals.size) document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && [...openModals].pop() === modalId.current) {
        onClose?.();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <FocusTrap active={isOpen}>
      <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={ariaLabel} onClick={onClose}>
        <div 
          className="modal-panel" 
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            className="modal-close" 
            type="button"  
            onClick={onClose}
            disabled={!onClose}
            aria-label="Fechar"
          >
            <FaTimes size={18} />
          </button>
          <div className="modal-content">
            {children}
          </div>
        </div>
      </div>
    </FocusTrap>
  );
}
