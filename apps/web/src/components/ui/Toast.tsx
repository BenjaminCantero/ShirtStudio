import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface ToastProps {
  type: "success" | "error" | "info";
  message: string;
  duration?: number;
  onClose?: () => void;
}

const TYPE_CONFIG: Record<
  ToastProps["type"],
  { border: string; text: string; bg: string; dot: string; icon: string }
> = {
  success: {
    border: "border-l-tertiary",
    text: "text-on-surface",
    bg: "bg-surface-high",
    dot: "bg-tertiary",
    icon: "✓",
  },
  error: {
    border: "border-l-error",
    text: "text-on-surface",
    bg: "bg-surface-high",
    dot: "bg-error",
    icon: "⚠",
  },
  info: {
    border: "border-l-primary",
    text: "text-on-surface",
    bg: "bg-surface-high",
    dot: "bg-primary",
    icon: "ℹ",
  },
};

export function Toast({ type, message, duration = 4000, onClose }: ToastProps) {
  const config = TYPE_CONFIG[type];
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setExiting(true);
      setTimeout(() => {
        setVisible(false);
        onClose?.();
      }, 200);
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!visible) return null;

  return (
    <div
      className={`flex min-w-[300px] max-w-md items-center gap-3 rounded-lg border-outline-variant border border-l-4 p-4 shadow-2xl transition-all duration-200 ${
        exiting ? "translate-x-4 opacity-0" : ""
      } ${config.border} ${config.bg}`}
      role="status"
      aria-live="polite"
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${config.dot}`} aria-hidden="true" />
      <p className={`text-sm ${config.text}`}>{message}</p>
      {onClose && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExiting(true);
            setTimeout(() => {
              setVisible(false);
              onClose();
            }, 200);
          }}
          className="text-on-surface-variant hover:text-on-surface ml-auto rounded p-1"
          aria-label="Cerrar notificación"
        >
          {config.icon}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ToastProvider + useToast (context-based programmatic toasts)
// ---------------------------------------------------------------------------

export interface ToastItem extends ToastProps {
  id: string;
}

interface ToastContextType {
  toasts: ToastItem[];
  toast: (toast: Omit<ToastProps, "id">) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

let _toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((config: Omit<ToastProps, "id">) => {
    const id = (++_toastId).toString();
    setToasts((prev) => [...prev, { ...config, id }]);
    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(() => ({ toasts, toast: addToast, dismiss }), [toasts, addToast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <Toast
              key={t.id}
              type={t.type}
              message={t.message}
              duration={t.duration}
              onClose={() => dismiss(t.id)}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
