"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { m } from "framer-motion";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Sparkles,
  Plus,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { LeftColumnBento } from "@/components/features/dashboard/bento/left-column-bento";
import { MiddleColumnBento } from "@/components/features/dashboard/bento/middle-column-bento";
import { RightColumnBento } from "@/components/features/dashboard/bento/right-column-bento";
import { NetWorthBento } from "@/components/features/dashboard/bento/net-worth-bento";
import { DeficitRecoveryCard } from "@/components/features/dashboard/bento/deficit-recovery-card";
const QuickSearchDialog = dynamic(
  () =>
    import("@/components/features/dashboard/widgets/quick-search-dialog").then(
      (mod) => mod.QuickSearchDialog
    ),
  { ssr: false }
);
const EditTransactionDialog = dynamic(
  () =>
    import("@/components/features/transactions/edit-transaction-dialog").then(
      (mod) => mod.EditTransactionDialog
    ),
  { ssr: false }
);
const MonthlyWrapDialog = dynamic(
  () =>
    import("@/components/features/dashboard/widgets/monthly-wrap-dialog").then(
      (mod) => mod.MonthlyWrapDialog
    ),
  { ssr: false }
);
import type {
  TransactionRow,
  BankAccountRow,
  BudgetItemRow,
  SavingsGoalRow,
  UpcomingBillRow,
  StockHoldingRow,
  DebtReceivableRow,
} from "@/lib/supabase/types";
import type { MonthlyData, CategoryExpense, Insight, FinancialSummary } from "@/lib/types";
import type { AvailableTransactionCategories } from "@/lib/supabase/queries";
import type { DeficitRecoveryPlan } from "@/lib/deficit-recovery-types";
import { formatCurrency, cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";

export interface DashboardClientProps {
  username: string;
  summary: FinancialSummary;
  monthlyData: MonthlyData[];
  categoryExpenses: CategoryExpense[];
  insights: Insight[];
  transactions: TransactionRow[];
  bankAccounts: BankAccountRow[];
  availableCategories: AvailableTransactionCategories;
  budgetItems: BudgetItemRow[];
  savingsGoals: SavingsGoalRow[];
  upcomingBills: UpcomingBillRow[];
  debtsReceivables?: DebtReceivableRow[];
  stockHoldings?: StockHoldingRow[];
  currentMonth: number;
  currentYear: number;
  recentNotifications: TransactionRow[];
  deficitRecoveryPlan: DeficitRecoveryPlan | null;
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function DashboardClient({
  username,
  summary,
  monthlyData,
  categoryExpenses,
  insights,
  transactions,
  bankAccounts,
  availableCategories,
  budgetItems,
  savingsGoals,
  upcomingBills,
  debtsReceivables = [],
  stockHoldings = [],
  currentMonth,
  currentYear,
  recentNotifications,
  deficitRecoveryPlan,
}: DashboardClientProps) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [wrapOpen, setWrapOpen] = useState(false);
  const [addTxOpen, setAddTxOpen] = useState(false);
  const [editTx, setEditTx] = useState<TransactionRow | null>(null);

  // Navigasi Filter Bulan
  const handlePrevMonth = () => {
    triggerHaptic("selection");
    let newMonth = currentMonth - 1;
    let newYear = currentYear;
    if (newMonth < 0) {
      newMonth = 11;
      newYear -= 1;
    }
    router.push(`/dashboard?month=${newMonth}&year=${newYear}`);
  };

  const handleNextMonth = () => {
    triggerHaptic("selection");
    let newMonth = currentMonth + 1;
    let newYear = currentYear;
    if (newMonth > 11) {
      newMonth = 0;
      newYear += 1;
    }
    router.push(`/dashboard?month=${newMonth}&year=${newYear}`);
  };

  const handleCurrentMonth = () => {
    triggerHaptic("selection");
    const now = new Date();
    router.push(`/dashboard?month=${now.getMonth()}&year=${now.getFullYear()}`);
  };

  const isCurrentMonthActive = () => {
    const now = new Date();
    return currentMonth === now.getMonth() && currentYear === now.getFullYear();
  };

  return (
    // ── 1. Full Viewport Background Wrapper ──
    <div className="min-h-screen bg-[#F7F4EE] dark:bg-[#0b0f1a] text-[#18181B] dark:text-[#f1f5f9] px-3 pb-3 pt-0 sm:p-5 md:p-6 lg:p-8 flex justify-center items-start selection:bg-brand-orange/20">
      {/* ── 2. Main Card Canvas / Outer Shell ── */}
      <m.div
        initial={{ opacity: 0.98, y: 0 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.1, ease: "easeOut" }}
        className="w-full max-w-7xl rounded-[28px] sm:rounded-[32px] md:rounded-[36px] bg-white dark:bg-slate-900 border border-black/[0.04] dark:border-slate-800 p-4 sm:p-6 md:p-8 lg:p-10 shadow-xs flex flex-col gap-5 sm:gap-6"
      >
        {/* ── 3. Top Navigation Bar (SavOr Pill Header) ── */}
        <DashboardHeader
          username={username}
          bankAccounts={bankAccounts}
          availableCategories={availableCategories}
          recentNotifications={recentNotifications}
          budgetItems={budgetItems}
          upcomingBills={upcomingBills}
          debtsReceivables={debtsReceivables}
        />

        {/* ── 4. Compact Command Strip (SavOr 1-Row Header) ── */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-1 min-w-0">
          {/* Left: Full Unclipped Dashboard Heading */}
          <h1 className="text-lg sm:text-2xl md:text-3xl font-black tracking-tight text-[var(--foreground)] whitespace-nowrap shrink-0">
            Dashboard
          </h1>

          {/* Right: Wrap Trigger + Search Trigger + Compact Month Pill */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Rekap Bulanan Trigger */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setWrapOpen(true);
              }}
              aria-label="Rekap Bulanan"
              title="Rekap Bulanan & Kirim Telegram"
              className="flex h-8 w-8 sm:h-9 sm:w-auto sm:px-3.5 items-center justify-center gap-1.5 rounded-full bg-[#FFF8DC] dark:bg-[#3D2E0A]/70 border border-[#F6CA65]/70 dark:border-amber-700/50 text-[#713F12] dark:text-[#FDE68A] hover:brightness-95 active:scale-95 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="hidden sm:inline text-xs font-extrabold whitespace-nowrap">
                Rekap
              </span>
            </button>

            {/* Mobile Compact Search Trigger */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setSearchOpen(true);
              }}
              aria-label="Cari transaksi"
              title="Cari transaksi (⌘K)"
              className="flex lg:hidden h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] active:scale-95 transition-all cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
            </button>

            {/* Desktop Wide Capsule Search Bar */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setSearchOpen(true);
              }}
              className="hidden lg:flex h-10 w-64 xl:w-72 px-3.5 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] items-center justify-between text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-all cursor-pointer group select-none"
              title="Cari transaksi (Shortcut: ⌘K)"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Search className="w-4 h-4 text-[var(--muted-foreground)] group-hover:text-[var(--brand-orange)] transition-colors shrink-0" />
                <span className="truncate">Cari transaksi...</span>
              </div>
              <span className="text-[10px] font-mono bg-[var(--surface-card)] px-2 py-0.5 rounded-full border border-[var(--card-border)] text-[var(--muted-foreground)] shrink-0">
                ⌘K
              </span>
            </button>

            {/* Compact Interactive Month Selector (< Nov '26 > on mobile, < Nov 2026 > on sm+) */}
            <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0 bg-[var(--surface-inset)] p-0.5 sm:p-1 rounded-full border border-[var(--card-border)]">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="h-6 w-6 sm:h-7 sm:w-7 flex items-center justify-center rounded-full hover:bg-[var(--surface-card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-all cursor-pointer active:scale-90"
                title="Bulan Sebelumnya"
                aria-label="Bulan Sebelumnya"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleCurrentMonth}
                className={cn(
                  "px-2 sm:px-3 py-1 rounded-full text-[10.5px] sm:text-xs font-bold transition-all cursor-pointer select-none whitespace-nowrap tabular-nums",
                  isCurrentMonthActive()
                    ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                    : "bg-[#E85024] text-white shadow-2xs"
                )}
                title={
                  isCurrentMonthActive()
                    ? "Bulan aktif saat ini"
                    : "Filter bulan aktif, klik untuk kembali ke bulan ini"
                }
              >
                <span className="sm:hidden">
                  {MONTH_NAMES[currentMonth].slice(0, 3)} &apos;{String(currentYear).slice(-2)}
                </span>
                <span className="hidden sm:inline">
                  {MONTH_NAMES[currentMonth].slice(0, 3)} {currentYear}
                </span>
              </button>

              <button
                type="button"
                onClick={handleNextMonth}
                className="h-6 w-6 sm:h-7 sm:w-7 flex items-center justify-center rounded-full hover:bg-[var(--surface-card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-all cursor-pointer active:scale-90"
                title="Bulan Berikutnya"
                aria-label="Bulan Berikutnya"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* ── Quick Search Dialog Modal (⌘K) ── */}
        {searchOpen && (
          <QuickSearchDialog
            open={searchOpen}
            onOpenChange={setSearchOpen}
            transactions={transactions}
            onSelectTransaction={(tx) => setEditTx(tx)}
          />
        )}

        {/* ── Edit Transaction Dialog ── */}
        {editTx && (
          <EditTransactionDialog
            transaction={editTx}
            bankAccounts={bankAccounts}
            availableCategories={availableCategories}
            open={!!editTx}
            onOpenChange={(open) => {
              if (!open) setEditTx(null);
            }}
          />
        )}

        {/* ── 5. Bento Grid System with Stagger Entrance (3 Kolom Modular) ── */}
        <main
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 w-full"
        >
          {/* ═════════ KOLOM 1 (Kiri): Rekening, Aksi Cepat, Wallet Status & Kekayaan Bersih ═════════ */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <LeftColumnBento
              summary={summary}
              bankAccounts={bankAccounts}
              availableCategories={availableCategories}
            />
            <NetWorthBento
              bankAccounts={bankAccounts}
              savingsGoals={savingsGoals}
              stockHoldings={stockHoldings}
              debtsReceivables={debtsReceivables}
              monthlyData={monthlyData}
            />
          </div>

          {/* ═════════ KOLOM 2 (Tengah): Arus Kas, Spend Rate, Tagihan, Split Bill & Goals ═════════ */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <MiddleColumnBento
              summary={summary}
              savingsGoals={savingsGoals}
              categoryExpenses={categoryExpenses}
              upcomingBills={upcomingBills}
              debtsReceivables={debtsReceivables}
              bankAccounts={bankAccounts}
              availableCategories={availableCategories}
            />
          </div>

          {/* ═════════ KOLOM 3 (Kanan): Rencana Pemulihan (jika ada) & Saham/Pasar IDX ═════════ */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <DeficitRecoveryCard plan={deficitRecoveryPlan} />
            <RightColumnBento
              summary={summary}
              monthlyData={monthlyData}
              budgetItems={budgetItems}
              stockHoldings={stockHoldings}
            />
          </div>
        </main>
        {wrapOpen && (
          <MonthlyWrapDialog
            open={wrapOpen}
            onOpenChange={setWrapOpen}
            periodLabel={`${MONTH_NAMES[currentMonth] || ""} ${currentYear}`}
            transactions={transactions}
            totalIncome={summary.totalIncome}
            totalExpense={summary.totalExpenses}
            totalBalance={summary.totalBalance}
            categoryExpenses={categoryExpenses}
          />
        )}

      </m.div>
    </div>
  );
}
