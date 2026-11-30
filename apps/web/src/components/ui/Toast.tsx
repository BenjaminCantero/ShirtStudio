import { useEffect, useState } from "react";

export interface ToastProps {
  type: "success" | "error" | "info";
  message: string;
  duration?: number;
  onClose?: () => void;
}

const TYPE_CONFIG: Record<
  ToastProps["type"],
  { border: string; text: string; bg: string; dot: string }
> = {
  success: {
    border: "border-accent-600",
    text: "text-accent-600",
    bg: "bg-accent-50 dark:bg-accent-50/20",
    dot: "bg-accent-600",
  },
  error: {
    border: "border-neutral-900",
    text: "text-neutral-900 dark:text-neutral-50",
    bg: "bg-neutral-100 dark:bg-neutral-800",
    dot: "bg-neutral-900 dark:bg-neutral-50",
  },
  info: {
    border: "border-neutral-500",
    text: "text-neutral-500 dark:text-neutral-400",
    bg: "bg-neutral-100 dark:bg-neutral-800",
    dot: "bg-neutral-500 dark:text-neutral-400",
  },
};

export function Toast({ type, message, duration = 4000, onClose }: ToastProps) {
  const config = TYPE_CONFIG[type];
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!visible) return null;

  return (
    <div
      className={`flex items-center gap-3 rounded-xl border-l-4 p-4 shadow-lg ${config.border} ${config.bg}`}
      role="status"
      aria-live="polite"
    >
      <span className={`h-2 w-2 rounded-full ${config.dot}`} aria-hidden="true" />
      <p className={`text-sm ${config.text}`}>{message}</p>
      {onClose && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setVisible(false);
            onClose();
          }}
          className="focus-visible:ring-accent-600 ml-auto rounded p-1 text-neutral-400 hover:text-neutral-600 focus-visible:ring-2 dark:hover:text-neutral-300"
          aria-label="Cerrar notificación"
        >
          ×
        </button>
      )}
    </div>
  );
}
