"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  X,
  Send,
  Copy,
  Check,
  TrendingUp,
  TrendingDown,
  Flame,
  Calendar,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { sendMonthlyWrapToTelegram } from "@/app/actions";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";
import type { TransactionRow } from "@/lib/supabase/types";

interface MonthlyWrapDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  periodLabel: string;
  transactions: TransactionRow[];
  totalIncome: number;
  totalExpense: number;
  totalBalance: number;
  categoryExpenses: { category: string; label?: string; amount: number }[];
}

export function MonthlyWrapDialog({
  open,
  onOpenChange,
  periodLabel,
  transactions,
  totalIncome,
  totalExpense,
  totalBalance,
  categoryExpenses,
}: MonthlyWrapDialogProps) {
  const { isPrivacyMode, formatMoney } = usePrivacy();
  const [sendingTelegram, setSendingTelegram] = useState(false);
  const [telegramFeedback, setTelegramFeedback] = useState<{
    type: "success" | "error";
    message: string;
    needsConnect?: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const metrics = useMemo(() => {
    const netCashflow = totalIncome - totalExpense;
    const savingsRate =
      totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0;

    const sortedCategories = [...categoryExpenses].sort((a, b) => b.amount - a.amount);
    const topCategory = sortedCategories[0] || null;
    const topCategoryShare =
      topCategory && totalExpense > 0
        ? Math.round((topCategory.amount / totalExpense) * 100)
        : 0;

    // Cari hari dengan pengeluaran terbesar
    const byDate: Record<string, number> = {};
    transactions.forEach((tx) => {
      if (tx.type === "expense") {
        byDate[tx.date] = (byDate[tx.date] || 0) + tx.amount;
      }
    });
    const peakEntry = Object.entries(byDate).sort((a, b) => b[1] - a[1])[0] || null;
    const activeSpendDays = Object.keys(byDate).length;
    const avgDailySpend = activeSpendDays > 0 ? Math.round(totalExpense / activeSpendDays) : 0;

    return {
      netCashflow,
      savingsRate,
      topCategoryLabel: topCategory?.label || topCategory?.category || "Belum ada",
      topCategoryAmount: topCategory?.amount || 0,
      topCategoryShare,
      peakDate: peakEntry ? peakEntry[0] : null,
      peakAmount: peakEntry ? peakEntry[1] : 0,
      avgDailySpend,
    };
  }, [transactions, totalIncome, totalExpense, categoryExpenses]);

  const handleSendTelegram = async () => {
    triggerHaptic("light");
    setSendingTelegram(true);
    setTelegramFeedback(null);

    const res = await sendMonthlyWrapToTelegram({
      periodLabel,
      totalIncome,
      totalExpense,
      netCashflow: metrics.netCashflow,
      savingsRate: metrics.savingsRate,
      topCategoryLabel: metrics.topCategoryLabel,
      topCategoryAmount: metrics.topCategoryAmount,
      totalBalance,
      transactionCount: transactions.length,
    });

    setSendingTelegram(false);
    if (res.success) {
      triggerHaptic("selection");
      setTelegramFeedback({
        type: "success",
        message: "Rekap bulanan berhasil dikirim ke Telegram Anda.",
      });
    } else {
      setTelegramFeedback({
        type: "error",
        message: res.error || "Gagal mengirim ke Telegram.",
        needsConnect: res.needsConnect,
      });
    }
  };

  const handleCopySummary = async () => {
    triggerHaptic("light");
    const lines = [
      `Rekap Bulanan SavOr (${periodLabel})`,
      `Pemasukan: ${formatCurrency(totalIncome)}`,
      `Pengeluaran: ${formatCurrency(totalExpense)}`,
      `Arus Kas Bersih: ${metrics.netCashflow >= 0 ? "+" : ""}${formatCurrency(metrics.netCashflow)}`,
      `Savings Rate: ${metrics.savingsRate}%`,
      `Kategori Terbesar: ${metrics.topCategoryLabel} (${formatCurrency(metrics.topCategoryAmount)})`,
      `Total Saldo: ${formatCurrency(totalBalance)}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const isSurplus = metrics.netCashflow >= 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showHandle
        hideClose
        className="sm:max-w-[520px] p-0 overflow-hidden bg-[var(--surface-card)] border border-[var(--card-border)] rounded-t-[32px] sm:rounded-[36px] shadow-2xl flex flex-col max-h-[88svh]"
      >
        {/* Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-3.5 border-b border-[var(--card-border)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <TactileIconBadge variant="yellow" size="md" shape="squircle">
              <Sparkles className="w-5 h-5" />
            </TactileIconBadge>
            <div className="min-w-0">
              <DialogTitle className="text-[17px] sm:text-lg font-extrabold tracking-tight text-[var(--foreground)] truncate">
                Rekap {periodLabel}
              </DialogTitle>
              <DialogDescription className="text-xs text-[var(--text-secondary)]">
                Performa arus kas bulan ini
              </DialogDescription>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Tutup rekap bulanan"
            className="w-8 h-8 rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--foreground)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 scrollbar-thin">
          {/* Hero Savings Rate Banner */}
          <div
            className={cn(
              "rounded-[24px] p-4 border flex items-center justify-between gap-3",
              isSurplus
                ? "bg-[#D8F5A2] dark:bg-[#1B3610] border-[#C2E884]/70 dark:border-emerald-800/50 text-[#166534] dark:text-[#D8F5A2]"
                : "bg-[#FFE8E0] dark:bg-[#3D1C14] border-[#F8C8B8]/80 dark:border-orange-900/50 text-[#C23B16] dark:text-[#FFA88C]"
            )}
          >
            <div className="min-w-0">
              <span className="text-[11px] font-extrabold uppercase tracking-wide opacity-80">
                {isSurplus ? "Bulan Surplus" : "Bulan Defisit"}
              </span>
              <p className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums mt-0.5 whitespace-nowrap">
                {isPrivacyMode
                  ? "*****"
                  : `${isSurplus ? "+" : ""}${formatMoney(metrics.netCashflow)}`}
              </p>
              <p className="text-[11px] font-semibold opacity-85 mt-0.5">
                {transactions.length} transaksi tercatat di periode ini
              </p>
            </div>

            <div className="shrink-0 rounded-2xl bg-white/80 dark:bg-black/25 px-3.5 py-2.5 text-center border border-black/[0.04] dark:border-white/[0.08]">
              <span className="block text-[10px] font-bold uppercase tracking-wide opacity-75">
                Savings Rate
              </span>
              <span className="text-xl font-black tabular-nums">
                {metrics.savingsRate}%
              </span>
            </div>
          </div>

          {/* Income vs Expense Mini Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#166534] dark:text-[#D8F5A2]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Pemasukan</span>
              </div>
              <p className="mt-1.5 text-sm sm:text-base font-black text-[var(--foreground)] tabular-nums whitespace-nowrap">
                {formatMoney(totalIncome)}
              </p>
            </div>

            <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#C23B16] dark:text-[#FFA88C]">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Pengeluaran</span>
              </div>
              <p className="mt-1.5 text-sm sm:text-base font-black text-[var(--foreground)] tabular-nums whitespace-nowrap">
                {formatMoney(totalExpense)}
              </p>
            </div>
          </div>

          {/* Behavioral Highlights */}
          <div className="rounded-[24px] bg-[var(--surface-inset)] border border-[var(--card-border)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <TactileIconBadge variant="peach" size="sm" shape="squircle">
                  <Flame className="w-3.5 h-3.5" />
                </TactileIconBadge>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Kategori Terbesar
                  </p>
                  <p className="text-xs sm:text-[13px] font-extrabold text-[var(--foreground)] truncate capitalize">
                    {metrics.topCategoryLabel} ({metrics.topCategoryShare}%)
                  </p>
                </div>
              </div>
              <span className="text-xs sm:text-[13px] font-black text-[var(--foreground)] tabular-nums whitespace-nowrap shrink-0">
                {formatMoney(metrics.topCategoryAmount)}
              </span>
            </div>

            <div className="h-px bg-[var(--card-border)]" />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <TactileIconBadge variant="blue" size="sm" shape="squircle">
                  <Calendar className="w-3.5 h-3.5" />
                </TactileIconBadge>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Hari Paling Boros
                  </p>
                  <p className="text-xs sm:text-[13px] font-extrabold text-[var(--foreground)] truncate">
                    {metrics.peakDate ? formatDate(metrics.peakDate, "dd MMM yyyy") : "Belum ada data"}
                  </p>
                </div>
              </div>
              <span className="text-xs sm:text-[13px] font-black text-[var(--foreground)] tabular-nums whitespace-nowrap shrink-0">
                {metrics.peakAmount > 0 ? formatMoney(metrics.peakAmount) : "-"}
              </span>
            </div>

            <div className="h-px bg-[var(--card-border)]" />

            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                Rata-rata Pengeluaran / Hari Aktif
              </span>
              <span className="font-black text-[var(--foreground)] tabular-nums whitespace-nowrap">
                {formatMoney(metrics.avgDailySpend)}
              </span>
            </div>
          </div>

          {/* Telegram Feedback */}
          {telegramFeedback && (
            <div
              className={cn(
                "rounded-2xl px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2 border",
                telegramFeedback.type === "success"
                  ? "bg-[#F4FCE6] dark:bg-[#1B3610]/70 border-[#D8F5A2] dark:border-emerald-800/50 text-[#166534] dark:text-[#D8F5A2]"
                  : "bg-[#FFE8E0] dark:bg-[#3D1C14]/70 border-[#F8C8B8] dark:border-orange-900/50 text-[#C23B16] dark:text-[#FFA88C]"
              )}
            >
              {telegramFeedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p>{telegramFeedback.message}</p>
                {telegramFeedback.needsConnect && (
                  <Link
                    href="/dashboard/profile"
                    onClick={() => onOpenChange(false)}
                    className="inline-block mt-1 underline font-extrabold"
                  >
                    Buka Pengaturan Telegram
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-5 py-3.5 pb-6 sm:pb-4 border-t border-[var(--card-border)] bg-[var(--surface-card)] flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopySummary}
            className="h-11 px-4 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)] flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSendTelegram}
            disabled={sendingTelegram}
            className="flex-1 h-11 px-4 rounded-full bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            {sendingTelegram ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mengirim...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Kirim ke Telegram</span>
              </>
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
