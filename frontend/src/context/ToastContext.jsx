import { createContext, useCallback, useContext, useState } from "react";
import { nanoid } from "@reduxjs/toolkit";

/* toast("Saved")  /  toast("Oops", "error")  /  toast("FYI", "info") from anywhere. */
const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback(id => setToasts(list => list.filter(t => t.id !== id)), []);
  const toast = useCallback((message, type = "success") => {
    const id = nanoid();
    setToasts(list => [...list.slice(-2), { id, message, type }]);   // keep max 3 on screen
    setTimeout(() => dismiss(id), 2800);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={"toast " + t.type} onClick={() => dismiss(t.id)}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
