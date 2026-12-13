import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2]",
        secondary: "bg-[var(--muted)] text-[var(--muted-foreground)]",
        destructive: "bg-[#FFE8E0] dark:bg-[#3D1C14] text-[#C23B16] dark:text-[#FFA88C]",
        outline: "border border-[var(--card-border)] text-[var(--foreground)]",
        income: "bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2]",
        expense: "bg-[#F5D5BE] dark:bg-[#3B2118] text-[#9A3412] dark:text-[#FCD5C5]",
        warning: "bg-[#F6CA65]/40 dark:bg-[#3D2E0A] text-[#713F12] dark:text-[#FDE68A]",
        info: "bg-[#DCE2FA] dark:bg-[#1E2442] text-[#3730A3] dark:text-[#DCE2FA]",
        brand: "bg-[var(--brand-orange)] text-white",
        dark: "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
