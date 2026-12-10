import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export default function Modal({ open, onClose, title, hint, width = 440, center, children }) {
  const boxRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";                  // stop the page scrolling behind
    const first = boxRef.current && boxRef.current.querySelector("input, textarea, select");
    if (first) first.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;
  // A portal renders the modal at the end of <body>, outside the page layout.
  return createPortal(
    <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" ref={boxRef} role="dialog" aria-modal="true" aria-label={title}
           style={{ maxWidth: width, textAlign: center ? "center" : undefined }}>
        <h3>{title}</h3>
        {hint && <p className="hint">{hint}</p>}
        {children}
      </div>
    </div>,
    document.body
  );
}
