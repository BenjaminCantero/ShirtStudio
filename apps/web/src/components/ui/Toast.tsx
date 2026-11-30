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
    border: "border-accent-600",
    text: "text-accent-600",
    bg: "bg-accent-50 dark:bg-accent-50/20",
    dot: "bg-accent-600",
    icon: "✓",
  },
  error: {
    border: "border-neutral-900",
    text: "text-neutral-900 dark:text-neutral-50",
    bg: "bg-neutral-100 dark:bg-neutral-800",
    dot: "bg-neutral-900 dark:bg-neutral-50",
    icon: "⚠",
  },
  info: {
    border: "border-neutral-500",
    text: "text-neutral-500 dark:text-neutral-400",
    bg: "bg-neutral-100 dark:bg-neutral-800",
    dot: "bg-neutral-500 dark:bg-neutral-700",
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
      className={`flex min-w-[300px] max-w-md items-center gap-3 rounded-xl border-l-4 p-4 shadow-lg transition-all duration-200 ${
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
          className="focus-visible:ring-accent-600 ml-auto rounded p-1 text-neutral-400 hover:text-neutral-600 focus-visible:ring-2 dark:hover:text-neutral-300"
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
