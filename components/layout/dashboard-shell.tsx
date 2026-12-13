"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { BottomNav } from "@/components/layout/bottom-nav";
import { RealtimeSyncProvider } from "@/components/providers/realtime-sync-provider";
import { PrivacyProvider } from "@/components/providers/privacy-provider";
import type { BankAccountRow } from "@/lib/supabase/types";
import type { AvailableTransactionCategories } from "@/lib/supabase/queries";

const TransactionDialog = dynamic(
  () =>
    import("@/components/features/transactions/transaction-dialog").then(
      (mod) => mod.TransactionDialog
    ),
  { ssr: false }
);

interface DashboardShellProps {
  children: React.ReactNode;
  userId: string;
  bankAccounts: BankAccountRow[];
  availableCategories: AvailableTransactionCategories;
}

export function DashboardShell({ children, userId, bankAccounts, availableCategories }: DashboardShellProps) {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <PrivacyProvider>
      <RealtimeSyncProvider userId={userId} />
      <div data-dashboard-shell="true" className="pb-safe-nav lg:pb-0">{children}</div>
      <BottomNav onAddClick={() => setDialogOpen(true)} />
      {dialogOpen && (
        <TransactionDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          bankAccounts={bankAccounts}
          availableCategories={availableCategories}
        />
      )}
    </PrivacyProvider>
  );
}
