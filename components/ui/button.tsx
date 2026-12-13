"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--brand-orange)] text-white shadow-sm hover:bg-[var(--brand-orange-hover)] active:scale-[0.98]",
        brand:
          "bg-[var(--brand-orange)] text-white shadow-sm hover:bg-[var(--brand-orange-hover)] active:scale-[0.98]",
        dark:
          "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-sm hover:opacity-90 active:scale-[0.98]",
        destructive:
          "bg-rose-600 text-white shadow-sm hover:bg-rose-700 active:scale-[0.98]",
        outline:
          "border border-[var(--card-border)] bg-transparent text-[var(--foreground)] hover:bg-[var(--muted)] active:scale-[0.98]",
        secondary:
          "bg-[var(--muted)] text-[var(--foreground)] hover:opacity-85 active:scale-[0.98]",
        ghost:
          "text-[var(--foreground)] hover:bg-[var(--muted)] active:scale-[0.98]",
        link:
          "text-[var(--brand-orange)] underline-offset-4 hover:underline p-0 h-auto",
        income:
          "bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2] hover:opacity-90 active:scale-[0.98]",
        expense:
          "bg-[#FFE8E0] dark:bg-[#3D1C14] text-[#C23B16] dark:text-[#FFA88C] hover:opacity-90 active:scale-[0.98]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs rounded-lg",
        lg: "h-12 px-6 text-base rounded-xl",
        icon: "h-9 w-9 rounded-xl",
        "icon-sm": "h-7 w-7 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
