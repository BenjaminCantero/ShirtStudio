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
          className="text-sm font-medium text-neutral-900 dark:text-neutral-100"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helper ? `${inputId}-message` : undefined}
        className={`bg-neutral-0 focus:ring-accent-600 focus:border-accent-600 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50 dark:disabled:bg-neutral-800 ${className ?? ""}`}
        {...props}
      />
      {(error || helper) && (
        <p
          id={`${inputId}-message`}
          className={`text-xs ${
            error
              ? "text-accent-600 dark:text-accent-400 font-medium"
              : "text-neutral-500 dark:text-neutral-400"
          }`}
        >
          {error ?? helper}
        </p>
      )}
    </div>
  );
}
