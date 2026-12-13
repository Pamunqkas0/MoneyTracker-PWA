"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Plus,
  PencilLine,
  CheckCircle2,
  Repeat,
  Wallet2,
  X,
  Loader2,
} from "lucide-react";
import { formatCurrency, formatDate, daysUntil, cn, resolveLogoUrl } from "@/lib/utils";
import { usePrivacy } from "@/components/providers/privacy-provider";
import type { BankAccountRow, UpcomingBillRow } from "@/lib/supabase/types";
import type { AvailableTransactionCategories } from "@/lib/supabase/queries";
import type { BillRepeatMode } from "@/app/actions/bills";
const BillDialog = dynamic(
  () => import("@/components/features/bills/bill-dialog").then((mod) => mod.BillDialog),
  { ssr: false }
);
import { payUpcomingBill } from "@/app/actions";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { SavOrIllustration } from "@/components/ui/illustrations";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

interface UpcomingBillsBentoProps {
  bills: UpcomingBillRow[];
  bankAccounts?: BankAccountRow[];
  availableCategories?: AvailableTransactionCategories;
}

const BILL_TICKET_THEMES = [
  {
    surface: "bg-[#FFF1E8] dark:bg-[#3B2118]/50 border-[#F5D5BE]/80 dark:border-orange-900/40",
    headerStrip: "bg-[#E85024] text-white",
    countdown: "bg-white/85 dark:bg-black/25 text-[#9A3412] dark:text-[#FCD5C5]",
  },
  {
    surface: "bg-[#FFF8DC] dark:bg-[#3D2E0A]/50 border-[#F6CA65]/70 dark:border-amber-800/40",
    headerStrip: "bg-[#1A1A1A] dark:bg-[#F6CA65] text-white dark:text-[#1A1A1A]",
    countdown: "bg-white/85 dark:bg-black/25 text-[#713F12] dark:text-[#FDE68A]",
  },
  {
    surface: "bg-[#EEF1FE] dark:bg-[#1E2442]/55 border-[#DCE2FA] dark:border-indigo-800/40",
    headerStrip: "bg-[#3730A3] text-white",
    countdown: "bg-white/85 dark:bg-black/25 text-[#3730A3] dark:text-[#DCE2FA]",
  },
  {
    surface: "bg-[#E9F7F4] dark:bg-[#132E35]/55 border-[#DAEFEA] dark:border-cyan-800/40",
    headerStrip: "bg-[#0E93B0] text-white",
    countdown: "bg-white/85 dark:bg-black/25 text-[#155E75] dark:text-[#86D9E6]",
  },
];

function previewNextDueDate(currentDueDate: string, mode: BillRepeatMode): string | null {
  if (mode === "none") return null;
  const [yStr, mStr, dStr] = currentDueDate.split("T")[0].split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;

  if (mode === "weekly") {
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + 7);
    return dt.toISOString().split("T")[0];
  }

  const targetMonthIndex = m;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = targetMonthIndex % 12;
  const lastDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, lastDay);
  return `${targetYear}-${String(normalizedMonth + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

export function UpcomingBillsBento({
  bills = [],
  bankAccounts = [],
  availableCategories,
}: UpcomingBillsBentoProps) {
  const { formatMoney } = usePrivacy();
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<UpcomingBillRow | null>(null);

  // Pay & Auto-Post Modal State
  const [payingBill, setPayingBill] = useState<UpcomingBillRow | null>(null);
  const [recordTransaction, setRecordTransaction] = useState(true);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [repeatMode, setRepeatMode] = useState<BillRepeatMode>("monthly");
  const [isSubmittingPay, setIsSubmittingPay] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const billsWithDays = bills
    .map((bill) => ({
      ...bill,
      daysLeft: daysUntil(bill.due_date),
    }))
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const overdueCount = billsWithDays.filter((b) => b.daysLeft < 0).length;
  const totalUpcomingAmount = billsWithDays.reduce((sum, b) => sum + Number(b.amount || 0), 0);

  const openAddDialog = () => {
    setEditingBill(null);
    setDialogOpen(true);
  };

  const openEditDialog = (bill: UpcomingBillRow) => {
    setEditingBill(bill);
    setDialogOpen(true);
  };

  const openPayModal = (bill: UpcomingBillRow) => {
    setPayingBill(bill);
    setRecordTransaction(bankAccounts.length > 0);
    setSelectedAccountId(bankAccounts[0]?.id ?? "");
    setRepeatMode("monthly");
    setPayError(null);
  };

  const handleConfirmPay = async () => {
    if (!payingBill || isSubmittingPay) return;
    if (recordTransaction && !selectedAccountId) {
      setPayError("Pilih rekening pembayaran terlebih dahulu.");
      return;
    }

    setIsSubmittingPay(true);
    setPayError(null);
    try {
      const res = await payUpcomingBill({
        billId: payingBill.id,
        bankAccountId: recordTransaction ? selectedAccountId : undefined,
        recordTransaction,
        repeatMode,
      });

      if (!res.success) {
        setPayError(res.error || "Gagal memproses pembayaran tagihan.");
        return;
      }

      setPayingBill(null);
      router.refresh();
    } catch {
      setPayError("Terjadi kesalahan saat menyimpan. Coba lagi.");
    } finally {
      setIsSubmittingPay(false);
    }
  };

  const nextDuePreview = payingBill ? previewNextDueDate(payingBill.due_date, repeatMode) : null;

  return (
    <>
      <div className="bg-[var(--surface-card)] rounded-[28px] sm:rounded-[32px] p-5 shadow-xs flex flex-col gap-3.5 border border-[var(--card-border)] transition-colors">
        {/* ── HEADER RINGKAS & TOTAL TAGIHAN ── */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-[var(--foreground)] tracking-tight leading-tight">
                Tagihan & Langganan
              </h3>
              {overdueCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#FFE8E0] dark:bg-[#3D1C14] text-[#C23B16] dark:text-[#FFA88C] text-[10px] font-extrabold tracking-tight shrink-0">
                  {overdueCount} Terlambat
                </span>
              )}
            </div>
            {billsWithDays.length > 0 && (
              <p className="text-[11px] font-semibold text-[var(--muted-foreground)] tabular-nums mt-0.5">
                {billsWithDays.length} aktif · Total {formatMoney(totalUpcomingAmount)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={openAddDialog}
              type="button"
              className="w-8 h-8 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] text-[var(--foreground)] hover:bg-[var(--brand-dark)] hover:text-[var(--brand-dark-foreground)] flex items-center justify-center transition-colors cursor-pointer"
              title="Tambah Tagihan"
              aria-label="Tambah Tagihan"
            >
              <Plus className="w-4 h-4 stroke-[2.3]" />
            </button>
            <Link
              href="/dashboard/budget"
              className="text-xs font-extrabold text-[#E85024] hover:underline"
            >
              Semua
            </Link>
          </div>
        </div>

        {/* ── RINGKASAN BEBAN BULANAN & PROYEKSI TAHUNAN ── */}
        {billsWithDays.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3 py-2">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                Rutin / Bulan
              </span>
              <span className="mt-0.5 block text-xs sm:text-[13px] font-black text-[var(--foreground)] tabular-nums whitespace-nowrap">
                {formatMoney(totalUpcomingAmount)}
              </span>
            </div>
            <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3 py-2">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                Proyeksi / Tahun
              </span>
              <span className="mt-0.5 block text-xs sm:text-[13px] font-black text-[#E85024] tabular-nums whitespace-nowrap">
                {formatMoney(totalUpcomingAmount * 12, true)}
              </span>
            </div>
          </div>
        )}

        {/* ── LIST OF BILLS ── */}
        <div className="flex flex-col gap-2.5">
          {billsWithDays.length === 0 ? (
            <div className="py-4 px-3.5 rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <SavOrIllustration variant="empty-bills" size="sm" className="w-16 h-16 sm:w-16 sm:h-16 rounded-2xl" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--foreground)]">Tidak ada tagihan aktif</p>
                  <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">Semua tagihan rutin aman terkendali.</p>
                </div>
              </div>
              <button
                onClick={openAddDialog}
                type="button"
                className="shrink-0 rounded-full bg-[#E85024] hover:bg-[#D44319] px-3 py-1.5 text-[11px] font-bold text-white transition-colors cursor-pointer"
              >
                + Tambah
              </button>
            </div>
          ) : (
            billsWithDays.slice(0, 3).map((bill, index) => {
              const isOverdue = bill.daysLeft < 0;
              const isToday = bill.daysLeft === 0;
              const isUrgent = bill.daysLeft <= 3 && bill.daysLeft >= 0;

              const ticketTheme = BILL_TICKET_THEMES[index % BILL_TICKET_THEMES.length];
              const dueMonthShort = formatDate(bill.due_date, "MMM").toUpperCase();
              const dueDayNum = formatDate(bill.due_date, "dd");

              const countdownLabel = isOverdue
                ? `Telat ${Math.abs(bill.daysLeft)} hari`
                : isToday
                ? "Jatuh tempo hari ini!"
                : isUrgent
                ? `${bill.daysLeft} hari lagi`
                : `${bill.daysLeft} hari lagi`;

              return (
                <div
                  key={bill.id}
                  className={cn(
                    "relative overflow-hidden rounded-[22px] border p-3.5 transition-all hover:-translate-y-0.5 flex flex-col gap-3",
                    ticketTheme.surface
                  )}
                >
                  {/* Top Half: Mini Calendar Stub + Name + Full Rp Nominal */}
                  <div className="flex items-center justify-between gap-3 min-w-0">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Playful Tactile Calendar Date Stub */}
                      <div className="w-12 shrink-0 rounded-xl bg-[var(--surface-card)] border border-black/[0.06] dark:border-white/10 shadow-2xs overflow-hidden text-center select-none">
                        <div
                          className={cn(
                            "py-1 text-[9px] font-black tracking-widest leading-none",
                            isOverdue ? "bg-[#E85024] text-white" : ticketTheme.headerStrip
                          )}
                        >
                          {dueMonthShort}
                        </div>
                        <div className="py-1.5 text-base font-black text-[var(--foreground)] tabular-nums leading-none">
                          {dueDayNum}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-[var(--muted-foreground)] truncate leading-snug">
                          {bill.name}
                        </h4>
                        <p className="mt-0.5 text-base sm:text-lg font-black text-[var(--foreground)] tracking-tight tabular-nums whitespace-nowrap leading-tight">
                          {formatMoney(bill.amount)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Ticket Perforation Divider with Crisp Flush Side Notches */}
                  <div className="relative -mx-3.5 flex items-center px-3.5">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-2 h-4 w-4 rounded-full bg-[var(--surface-card)] border-r border-black/[0.06] dark:border-white/10"
                    />
                    <div className="w-full border-t border-dashed border-black/15 dark:border-white/15" />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2 h-4 w-4 rounded-full bg-[var(--surface-card)] border-l border-black/[0.06] dark:border-white/10"
                    />
                  </div>

                  {/* Bottom Half: Countdown Badge vs Edit & Dark SavOr Bayar Pill */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[10px] font-extrabold leading-none truncate",
                        isOverdue
                          ? "bg-[#E85024] text-white"
                          : ticketTheme.countdown
                      )}
                    >
                      {countdownLabel}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => openEditDialog(bill)}
                        type="button"
                        className="h-8 w-8 rounded-full bg-[var(--surface-card)] border border-black/[0.05] dark:border-white/10 text-[var(--muted-foreground)] hover:text-[var(--foreground)] flex items-center justify-center transition-colors cursor-pointer"
                        title="Edit Tagihan"
                        aria-label={`Edit ${bill.name}`}
                      >
                        <PencilLine className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => openPayModal(bill)}
                        type="button"
                        className="h-8 px-3.5 rounded-full bg-[var(--brand-dark)] hover:opacity-90 active:scale-95 text-[var(--brand-dark-foreground)] flex items-center gap-1.5 text-[11px] font-extrabold transition-all shadow-2xs cursor-pointer"
                        title="Bayar & Catat Transaksi"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#8CE644] stroke-[2.5]" />
                        <span>Bayar</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── MODAL BAYAR & AUTO-POST TAGIHAN ── */}
      <Dialog
        open={Boolean(payingBill)}
        onOpenChange={(open) => {
          if (!open && !isSubmittingPay) {
            setPayingBill(null);
            setPayError(null);
          }
        }}
      >
        <DialogContent
          hideClose
          showHandle
          className="p-0 overflow-hidden flex flex-col max-h-[90svh] sm:max-h-[86vh] h-auto rounded-t-[32px] sm:rounded-[36px] bg-[var(--surface-card)] border border-[var(--card-border)] shadow-2xl max-w-md w-full text-[var(--foreground)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2 sm:px-6 sm:pt-5">
            <div className="flex items-center gap-3 min-w-0">
              <TactileIconBadge size="md" variant="lime" shape="squircle">
                <CheckCircle2 className="w-5 h-5 stroke-[2.3]" />
              </TactileIconBadge>
              <div className="min-w-0">
                <DialogTitle className="text-base sm:text-lg font-black tracking-tight">
                  Bayar Tagihan
                </DialogTitle>
                <DialogDescription className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  Catat bayar & ulang otomatis
                </DialogDescription>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPayingBill(null)}
              disabled={isSubmittingPay}
              aria-label="Tutup dialog"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2.3]" />
            </button>
          </div>

          {/* Body */}
          {payingBill && (
            <div className="overflow-y-auto px-5 py-3 sm:px-6 flex flex-col gap-4">
              {/* Bill Summary Card */}
              <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-2xl bg-[var(--surface-card)] border border-[var(--card-border)] flex items-center justify-center text-lg shrink-0">
                    {payingBill.emoji || "🧾"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[var(--foreground)] truncate">
                      {payingBill.name}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--muted-foreground)] mt-0.5">
                      Jatuh tempo {formatDate(payingBill.due_date, "dd MMM yyyy")}
                    </p>
                  </div>
                </div>
                <p className="text-sm sm:text-base font-black text-[var(--foreground)] tabular-nums shrink-0">
                  {formatCurrency(payingBill.amount)}
                </p>
              </div>

              {/* Toggle: Catat sebagai Transaksi & Potong Saldo */}
              <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Wallet2 className="w-4 h-4 text-[#E85024] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--foreground)]">
                        Catat transaksi & potong saldo
                      </p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        Otomatis masuk riwayat pengeluaran
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={recordTransaction}
                    disabled={bankAccounts.length === 0}
                    onClick={() => setRecordTransaction((prev) => !prev)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-40",
                      recordTransaction ? "bg-[#5BB82A]" : "bg-stone-300 dark:bg-slate-700"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform",
                        recordTransaction ? "translate-x-5.5" : "translate-x-1"
                      )}
                    />
                  </button>
                </div>

                {/* Bank Account Selector */}
                {recordTransaction && bankAccounts.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--card-border)]">
                    {bankAccounts.map((acc) => {
                      const isSelected = acc.id === selectedAccountId;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => setSelectedAccountId(acc.id)}
                          className={cn(
                            "flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer min-w-0",
                            isSelected
                              ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] border-transparent shadow-xs"
                              : "bg-[var(--surface-card)] text-[var(--foreground)] border-[var(--card-border)] hover:bg-[var(--surface-muted)]"
                          )}
                        >
                          <div className="h-6 w-6 rounded-full bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                            {acc.logo?.startsWith("/") ? (
                              <img
                                src={resolveLogoUrl(acc.logo)}
                                alt={acc.name}
                                width={20}
                                height={20}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="text-xs">{acc.logo || "🏦"}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold truncate leading-tight">{acc.name}</p>
                            <p
                              className={cn(
                                "text-[10px] font-medium tabular-nums truncate",
                                isSelected ? "opacity-80" : "text-[var(--muted-foreground)]"
                              )}
                            >
                              {formatCurrency(acc.balance, true)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {bankAccounts.length === 0 && (
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    Tambahkan rekening terlebih dahulu untuk memotong saldo otomatis.
                  </p>
                )}
              </div>

              {/* Repeat Mode Selector */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--foreground)]">
                  <Repeat className="w-3.5 h-3.5 text-[#E85024]" />
                  <span>Pengulangan Tagihan</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "monthly", label: "Bulanan" },
                      { id: "weekly", label: "Mingguan" },
                      { id: "none", label: "Sekali Saja" },
                    ] as const
                  ).map((opt) => {
                    const active = repeatMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRepeatMode(opt.id)}
                        className={cn(
                          "py-2 px-3 rounded-full text-xs font-bold transition-all cursor-pointer border",
                          active
                            ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] border-transparent shadow-2xs"
                            : "bg-[var(--surface-inset)] text-[var(--muted-foreground)] border-[var(--card-border)] hover:text-[var(--foreground)]"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {nextDuePreview
                    ? `Jatuh tempo berikutnya otomatis dijadwalkan pada ${formatDate(nextDuePreview, "dd MMM yyyy")}.`
                    : "Tagihan akan dihapus dari daftar setelah ditandai lunas."}
                </p>
              </div>

              {payError && (
                <p
                  role="alert"
                  className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400"
                >
                  {payError}
                </p>
              )}
            </div>
          )}

          {/* Footer CTA */}
          <div className="p-5 pt-2 sm:px-6 bg-[var(--surface-card)] border-t border-[var(--card-border)]">
            <button
              type="button"
              onClick={handleConfirmPay}
              disabled={isSubmittingPay}
              className="w-full min-h-11 rounded-full bg-[#E85024] hover:bg-[#D44319] active:scale-[0.98] text-white text-sm font-black flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-60"
            >
              {isSubmittingPay ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    {recordTransaction ? "Bayar & Catat Transaksi" : "Tandai Lunas"}
                  </span>
                </>
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {dialogOpen && (
        <BillDialog
          bill={editingBill}
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setEditingBill(null);
          }}
          availableCategories={availableCategories}
        />
      )}
    </>
  );
}
