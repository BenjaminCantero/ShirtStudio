import type { InputHTMLAttributes } from "react";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  error?: string;
  helper?: string;
  disabled?: boolean;
  className?: string;
}

export function Input({ label, error, helper, disabled, className, id, ...props }: InputProps) {
  const inputId = id || "input";
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-on-surface"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helper ? `${inputId}-message` : undefined}
        className={`bg-surface-high text-on-surface placeholder:text-on-surface-variant focus:border-primary w-full rounded-lg border px-3 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${error ? "border-error" : "border-outline-strong"} ${className ?? ""}`}
        {...props}
      />
      {(error || helper) && (
        <p
          id={`${inputId}-message`}
          className={`text-xs ${
            error ? "text-error-fg font-medium" : "text-on-surface-variant"
          }`}
        >
          {error ?? helper}
        </p>
      )}
    </div>
  );
}
