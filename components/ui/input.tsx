import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    const isTemporal = type === "date" || type === "time" || type === "datetime-local";
    return (
      <input
        type={type}
        className={cn(
          isTemporal
            ? "block h-10 w-full max-w-full min-w-0 appearance-none"
            : "flex h-10 w-full min-w-0",
          "rounded-2xl border border-[var(--card-border)] bg-[var(--surface-inset)] px-3.5 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--text-secondary)] transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-[#E85024]/30 focus:border-[#E85024]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
