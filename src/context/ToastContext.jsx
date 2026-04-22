import { createContext, useContext, useMemo, useState } from "react";

const ToastContext = createContext(null);

let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  const showToast = ({
    type = "info",
    title = "Info",
    message = "",
    duration = 3000,
  }) => {
    const id = ++toastId;

    setToasts((prev) => [
      ...prev,
      {
        id,
        type,
        title,
        message,
      },
    ]);

    window.setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const toast = useMemo(
    () => ({
      success: (message, title = "Berhasil") =>
        showToast({ type: "success", title, message }),
      error: (message, title = "Gagal") =>
        showToast({ type: "error", title, message }),
      info: (message, title = "Info") =>
        showToast({ type: "info", title, message }),
      warning: (message, title = "Perhatian") =>
        showToast({ type: "warning", title, message }),
    }),
    []
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}

      <div className="toast-container">
        {toasts.map((item) => (
          <div key={item.id} className={`toast toast--${item.type}`}>
            <div className="toast__icon">
              {item.type === "success" && "✅"}
              {item.type === "error" && "❌"}
              {item.type === "warning" && "⚠️"}
              {item.type === "info" && "ℹ️"}
            </div>

            <div className="toast__content">
              <div className="toast__title">{item.title}</div>
              <div className="toast__message">{item.message}</div>
            </div>

            <button
              type="button"
              className="toast__close"
              onClick={() => removeToast(item.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast harus dipakai di dalam ToastProvider");
  }

  return context;
}