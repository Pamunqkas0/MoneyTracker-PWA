"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Users,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  Trash2,
  X,
  Loader2,
  Wallet2,
  UserPlus,
} from "lucide-react";
import { formatCurrency, formatDate, cn, resolveLogoUrl } from "@/lib/utils";
import { usePrivacy } from "@/components/providers/privacy-provider";
import type { BankAccountRow, DebtReceivableRow } from "@/lib/supabase/types";
import {
  addDebtReceivable,
  settleDebtReceivable,
  deleteDebtReceivable,
} from "@/app/actions";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { SavOrIllustration } from "@/components/ui/illustrations";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

interface DebtsReceivablesBentoProps {
  items: DebtReceivableRow[];
  bankAccounts?: BankAccountRow[];
}

type FilterTab = "open" | "receivable" | "debt" | "settled";
type AddMode = "split" | "receivable" | "debt";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function DebtsReceivablesBento({
  items = [],
  bankAccounts = [],
}: DebtsReceivablesBentoProps) {
  const router = useRouter();
  const [filterTab, setFilterTab] = useState<FilterTab>("open");

  // Add Dialog State
  const { formatMoney } = usePrivacy();
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<AddMode>("split");
  const [title, setTitle] = useState("");
  const [personName, setPersonName] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [totalBillInput, setTotalBillInput] = useState("");
  const [includeSelf, setIncludeSelf] = useState(true);
  const [splitFriends, setSplitFriends] = useState<string[]>(["", ""]);
  const [dueDate, setDueDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Settle Dialog State
  const [settlingItem, setSettlingItem] = useState<DebtReceivableRow | null>(null);
  const [settleAmountInput, setSettleAmountInput] = useState("");
  const [recordTx, setRecordTx] = useState(true);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [isSettling, setIsSettling] = useState(false);
  const [settleError, setSettleError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const summary = useMemo(() => {
    let totalReceivable = 0;
    let totalDebt = 0;
    let receivableCount = 0;
    let debtCount = 0;

    items.forEach((item) => {
      if (item.status !== "open") return;
      const remaining = Math.max(0, Number(item.amount) - Number(item.paid_amount || 0));
      if (item.type === "receivable") {
        totalReceivable += remaining;
        receivableCount += 1;
      } else {
        totalDebt += remaining;
        debtCount += 1;
      }
    });

    return { totalReceivable, totalDebt, receivableCount, debtCount };
  }, [items]);

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (filterTab === "open") return item.status === "open";
      if (filterTab === "receivable") return item.status === "open" && item.type === "receivable";
      if (filterTab === "debt") return item.status === "open" && item.type === "debt";
      return item.status === "settled";
    });
  }, [items, filterTab]);

  // Split bill calculation preview
  const validFriendNames = splitFriends.map((f) => f.trim()).filter(Boolean);
  const totalBillNum = Number(totalBillInput.replace(/[^0-9]/g, "")) || 0;
  const divisor = validFriendNames.length + (includeSelf ? 1 : 0);
  const splitPerPerson = divisor > 0 && totalBillNum > 0 ? Math.round(totalBillNum / divisor) : 0;

  const resetAddForm = (mode: AddMode = "split") => {
    setAddMode(mode);
    setTitle("");
    setPersonName("");
    setAmountInput("");
    setTotalBillInput("");
    setIncludeSelf(true);
    setSplitFriends(["", ""]);
    setDueDate("");
    setAddError(null);
  };

  const openAddDialog = (mode: AddMode = "split") => {
    resetAddForm(mode);
    setAddOpen(true);
  };

  const openSettleDialog = (item: DebtReceivableRow) => {
    const remaining = Math.max(0, Number(item.amount) - Number(item.paid_amount || 0));
    setSettlingItem(item);
    setSettleAmountInput(String(remaining));
    setRecordTx(bankAccounts.length > 0);
    setSelectedAccountId(bankAccounts[0]?.id ?? "");
    setSettleError(null);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setAddError(null);

    if (!title.trim()) {
      setAddError("Masukkan judul keperluan terlebih dahulu.");
      return;
    }

    if (addMode === "split") {
      if (totalBillNum <= 0) {
        setAddError("Masukkan total tagihan yang valid.");
        return;
      }
      if (validFriendNames.length === 0) {
        setAddError("Masukkan minimal 1 nama teman untuk split bill.");
        return;
      }
    } else {
      const singleAmount = Number(amountInput.replace(/[^0-9]/g, "")) || 0;
      if (!personName.trim()) {
        setAddError("Masukkan nama pihak / teman.");
        return;
      }
      if (singleAmount <= 0) {
        setAddError("Masukkan nominal lebih dari Rp 0.");
        return;
      }
    }

    setIsSaving(true);
    try {
      const people =
        addMode === "split"
          ? validFriendNames.map((name) => ({ personName: name, amount: splitPerPerson }))
          : [{ personName: personName.trim(), amount: Number(amountInput.replace(/[^0-9]/g, "")) }];

      const res = await addDebtReceivable({
        type: addMode === "debt" ? "debt" : "receivable",
        title: title.trim(),
        people,
        totalBillAmount: addMode === "split" ? totalBillNum : null,
        dueDate: dueDate || null,
      });

      if (!res.success) {
        setAddError(res.error || "Gagal menyimpan catatan.");
        return;
      }

      setAddOpen(false);
      router.refresh();
    } catch {
      setAddError("Terjadi kesalahan saat menyimpan.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmSettle = async () => {
    if (!settlingItem || isSettling) return;
    const payVal = Number(settleAmountInput.replace(/[^0-9]/g, "")) || 0;
    if (payVal <= 0) {
      setSettleError("Masukkan nominal pelunasan yang valid.");
      return;
    }
    if (recordTx && !selectedAccountId) {
      setSettleError("Pilih rekening terlebih dahulu.");
      return;
    }

    setIsSettling(true);
    setSettleError(null);
    try {
      const res = await settleDebtReceivable({
        id: settlingItem.id,
        payAmount: payVal,
        bankAccountId: recordTx ? selectedAccountId : undefined,
        recordTransaction: recordTx,
      });
      if (!res.success) {
        setSettleError(res.error || "Gagal memproses pelunasan.");
        return;
      }
      setSettlingItem(null);
      router.refresh();
    } catch {
      setSettleError("Terjadi kesalahan saat memproses pelunasan.");
    } finally {
      setIsSettling(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await deleteDebtReceivable(id);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <section className="bg-[var(--surface-card)] rounded-[28px] sm:rounded-[32px] p-5 shadow-xs flex flex-col gap-3.5 border border-[var(--card-border)] transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-black text-[var(--foreground)] tracking-tight leading-tight">
              Split Bill & Piutang
            </h3>
            <p className="text-[11px] font-medium text-[var(--muted-foreground)] mt-0.5">
              Talangan & utang pribadi
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAddDialog("split")}
            className="h-8 px-3 rounded-full bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] text-[11px] font-bold flex items-center gap-1 hover:opacity-90 active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Catat</span>
          </button>
        </div>

        {/* Dual Summary Mini Cards */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setFilterTab("receivable")}
            className="rounded-2xl bg-[#F4FCE6] dark:bg-[#1B3610]/45 border border-[#D8F5A2]/80 dark:border-emerald-800/40 p-3 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-[#166534] dark:text-[#D8F5A2]">
                Piutang
              </span>
              <span className="rounded-full bg-[#D8F5A2] dark:bg-[#1B3610] px-1.5 py-0.5 text-[9px] font-black tabular-nums text-[#166534] dark:text-[#D8F5A2]">
                {summary.receivableCount}
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm font-black text-[var(--foreground)] tabular-nums whitespace-nowrap tracking-tight">
              {formatMoney(summary.totalReceivable)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setFilterTab("debt")}
            className="rounded-2xl bg-[#FFF3EE] dark:bg-[#3B2118]/45 border border-[#F5D5BE]/80 dark:border-orange-900/40 p-3 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-[#9A3412] dark:text-[#FCD5C5]">
                Utang
              </span>
              <span className="rounded-full bg-[#F5D5BE] dark:bg-[#3B2118] px-1.5 py-0.5 text-[9px] font-black tabular-nums text-[#9A3412] dark:text-[#FCD5C5]">
                {summary.debtCount}
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm font-black text-[var(--foreground)] tabular-nums whitespace-nowrap tracking-tight">
              {formatMoney(summary.totalDebt)}
            </p>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {(
            [
              { id: "open", label: "Aktif" },
              { id: "receivable", label: "Piutang" },
              { id: "debt", label: "Utang" },
              { id: "settled", label: "Lunas" },
            ] as const
          ).map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={cn(
                  "px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer shrink-0",
                  active
                    ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)]"
                    : "bg-[var(--surface-inset)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* List */}
        {visibleItems.length === 0 ? (
          <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <SavOrIllustration
                variant="empty-transactions"
                size="sm"
                className="w-16 h-16 sm:w-16 sm:h-16 rounded-2xl"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--foreground)]">
                  {filterTab === "settled" ? "Belum ada lunas" : "Belum ada catatan"}
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5">
                  Catat split bill atau utang.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openAddDialog("split")}
              className="shrink-0 rounded-full bg-[#E85024] hover:bg-[#D44319] px-3 py-1.5 text-[11px] font-bold text-white transition-colors cursor-pointer"
            >
              Split Bill
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto scrollbar-thin pr-0.5">
            {visibleItems.map((item) => {
              const isReceivable = item.type === "receivable";
              const total = Number(item.amount) || 0;
              const paid = Number(item.paid_amount) || 0;
              const remaining = Math.max(0, total - paid);
              const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2.5 min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <TactileIconBadge
                        size="sm"
                        shape="squircle"
                        variant={isReceivable ? "lime" : "peach"}
                        className="font-black text-[11px]"
                      >
                        {getInitials(item.person_name)}
                      </TactileIconBadge>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-extrabold text-[var(--foreground)] truncate">
                            {item.person_name}
                          </span>
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded-full text-[9px] font-extrabold shrink-0",
                              isReceivable
                                ? "bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2]"
                                : "bg-[#F5D5BE] dark:bg-[#3B2118] text-[#9A3412] dark:text-[#FCD5C5]"
                            )}
                          >
                            {isReceivable ? "Piutang" : "Utang"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--muted-foreground)] truncate mt-0.5">
                          {item.title}
                          {item.due_date ? ` · ${formatDate(item.due_date, "dd MMM")}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs sm:text-sm font-black text-[var(--foreground)] tabular-nums whitespace-nowrap">
                        {formatMoney(item.status === "settled" ? total : remaining)}
                      </p>
                      {paid > 0 && item.status === "open" && (
                        <p className="text-[10px] font-semibold text-[var(--muted-foreground)] tabular-nums">
                          {pct}% terbayar
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Partial Payment Progress Bar */}
                  {paid > 0 && item.status === "open" && (
                    <div className="flex items-center gap-1 w-full h-2" aria-hidden="true">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          isReceivable ? "bg-[#7BD93A]" : "bg-[#E85024]"
                        )}
                        style={{ width: `${pct}%` }}
                      />
                      <div className="w-[2px] h-full rounded-full bg-[#1A1A1A] dark:bg-[#F5F3EE] shrink-0" />
                      <div className="h-full flex-1 rounded-full bg-black/[0.06] dark:bg-white/10" />
                    </div>
                  )}

                  {/* Row Actions */}
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      disabled={deletingId === item.id}
                      aria-label={`Hapus catatan ${item.person_name}`}
                      className="h-7 w-7 rounded-full bg-[var(--surface-card)] border border-[var(--card-border)] text-[var(--muted-foreground)] hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {item.status === "open" ? (
                      <button
                        type="button"
                        onClick={() => openSettleDialog(item)}
                        className="h-7 px-3 rounded-full bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] text-[11px] font-extrabold flex items-center gap-1 hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3 text-[#8CE644] stroke-[2.5]" />
                        <span>{isReceivable ? "Sudah Bayar" : "Lunasi"}</span>
                      </button>
                    ) : (
                      <span className="h-7 px-2.5 rounded-full bg-[#D8F5A2]/60 dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2] text-[10px] font-extrabold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Lunas</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── MODAL CATAT SPLIT BILL / PIUTANG / UTANG ── */}
      <Dialog open={addOpen} onOpenChange={(open) => !isSaving && setAddOpen(open)}>
        <DialogContent
          hideClose
          showHandle
          className="p-0 overflow-hidden flex flex-col max-h-[90svh] sm:max-h-[86vh] h-auto rounded-t-[32px] sm:rounded-[36px] bg-[var(--surface-card)] border border-[var(--card-border)] shadow-2xl max-w-md w-full text-[var(--foreground)]"
        >
          <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2 sm:px-6 sm:pt-5">
            <div className="flex items-center gap-3 min-w-0">
              <TactileIconBadge size="md" variant="coral" shape="squircle">
                <Users className="w-5 h-5 stroke-[2.2]" />
              </TactileIconBadge>
              <div className="min-w-0">
                <DialogTitle className="text-base sm:text-lg font-black tracking-tight">
                  Split Bill & Piutang
                </DialogTitle>
                <DialogDescription className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  Split bill atau catat piutang
                </DialogDescription>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              disabled={isSaving}
              aria-label="Tutup dialog"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2.3]" />
            </button>
          </div>

          <form onSubmit={handleSaveEntry} className="flex flex-col overflow-hidden">
            <div className="overflow-y-auto px-5 py-3 sm:px-6 flex flex-col gap-3.5">
              {/* Mode Switcher */}
              <div className="grid grid-cols-3 gap-1.5 bg-[var(--surface-inset)] p-1 rounded-full border border-[var(--card-border)]">
                {(
                  [
                    { id: "split", label: "Split Bill" },
                    { id: "receivable", label: "Piutang" },
                    { id: "debt", label: "Utang" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAddMode(m.id)}
                    className={cn(
                      "py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                      addMode === m.id
                        ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Keperluan */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[var(--foreground)]">Keperluan</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    addMode === "split"
                      ? "Mis. Makan Malam Bareng"
                      : addMode === "receivable"
                        ? "Mis. Talangan Tiket Konser"
                        : "Mis. Pinjaman Sementara"
                  }
                  className="h-11 rounded-xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3.5 text-sm font-medium text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[#E85024]"
                />
              </div>

              {addMode === "split" ? (
                <>
                  {/* Total Tagihan */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[var(--foreground)]">
                      Total Tagihan (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={totalBillInput}
                      onChange={(e) => setTotalBillInput(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="300000"
                      className="h-11 rounded-xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3.5 text-sm font-bold tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[#E85024]"
                    />
                  </div>

                  {/* Include Self Toggle */}
                  <label className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3.5 py-2.5 cursor-pointer">
                    <span className="text-xs font-semibold text-[var(--foreground)]">
                      Termasuk porsi saya (dibagi {Math.max(1, divisor)} orang)
                    </span>
                    <input
                      type="checkbox"
                      checked={includeSelf}
                      onChange={(e) => setIncludeSelf(e.target.checked)}
                      className="h-4 w-4 accent-[#E85024] rounded"
                    />
                  </label>

                  {/* Friend Names */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[var(--foreground)]">
                        Teman yang Ditalangi
                      </label>
                      <button
                        type="button"
                        onClick={() => setSplitFriends((prev) => [...prev, ""])}
                        className="text-[11px] font-bold text-[#E85024] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Tambah Teman</span>
                      </button>
                    </div>
                    <div className="flex flex-col gap-2">
                      {splitFriends.map((friend, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={friend}
                            onChange={(e) => {
                              const next = [...splitFriends];
                              next[idx] = e.target.value;
                              setSplitFriends(next);
                            }}
                            placeholder={`Nama teman ${idx + 1}`}
                            className="h-10 flex-1 rounded-xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3 text-sm font-medium text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[#E85024]"
                          />
                          {splitFriends.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setSplitFriends((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="Hapus teman"
                              className="h-10 w-10 rounded-xl bg-[var(--surface-inset)] text-[var(--muted-foreground)] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Live Split Preview */}
                  {splitPerPerson > 0 && validFriendNames.length > 0 && (
                    <div className="rounded-2xl bg-[#F4FCE6] dark:bg-[#1B3610]/45 border border-[#D8F5A2]/80 dark:border-emerald-800/40 p-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#166534] dark:text-[#D8F5A2]">
                        Porsi per orang ({validFriendNames.length} piutang)
                      </span>
                      <span className="text-sm font-black text-[#166534] dark:text-[#D8F5A2] tabular-nums">
                        {formatCurrency(splitPerPerson)}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[var(--foreground)]">
                      {addMode === "receivable" ? "Nama Teman / Pihak" : "Nama Pemberi Pinjaman"}
                    </label>
                    <input
                      type="text"
                      value={personName}
                      onChange={(e) => setPersonName(e.target.value)}
                      placeholder="Nama lengkap atau panggilan"
                      className="h-11 rounded-xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3.5 text-sm font-medium text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[#E85024]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-[var(--foreground)]">Nominal (Rp)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="150000"
                      className="h-11 rounded-xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3.5 text-sm font-bold tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[#E85024]"
                    />
                  </div>
                </>
              )}

              {/* Optional Due Date */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[var(--foreground)]">
                  Target Tanggal Lunas (Opsional)
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="block w-full max-w-full min-w-0 h-10 rounded-xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3 text-sm font-medium text-[var(--foreground)] appearance-none focus:outline-none focus:ring-2 focus:ring-[#E85024]"
                />
              </div>

              {addError && (
                <p
                  role="alert"
                  className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400"
                >
                  {addError}
                </p>
              )}
            </div>

            <div className="p-5 pt-2 sm:px-6 bg-[var(--surface-card)] border-t border-[var(--card-border)]">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full min-h-11 rounded-full bg-[#E85024] hover:bg-[#D44319] active:scale-[0.98] text-white text-sm font-black flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <span>
                    {addMode === "split"
                      ? `Simpan ${validFriendNames.length || ""} Split Bill`
                      : addMode === "receivable"
                        ? "Simpan Piutang"
                        : "Simpan Utang"}
                  </span>
                )}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── MODAL PELUNASAN (SETTLE) ── */}
      <Dialog
        open={Boolean(settlingItem)}
        onOpenChange={(open) => {
          if (!open && !isSettling) {
            setSettlingItem(null);
            setSettleError(null);
          }
        }}
      >
        <DialogContent
          hideClose
          showHandle
          className="p-0 overflow-hidden flex flex-col max-h-[90svh] sm:max-h-[86vh] h-auto rounded-t-[32px] sm:rounded-[36px] bg-[var(--surface-card)] border border-[var(--card-border)] shadow-2xl max-w-md w-full text-[var(--foreground)]"
        >
          {settlingItem && (
            <>
              <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2 sm:px-6 sm:pt-5">
                <div className="flex items-center gap-3 min-w-0">
                  <TactileIconBadge
                    size="md"
                    variant={settlingItem.type === "receivable" ? "lime" : "peach"}
                    shape="squircle"
                  >
                    {settlingItem.type === "receivable" ? (
                      <ArrowDownLeft className="w-5 h-5 stroke-[2.3]" />
                    ) : (
                      <ArrowUpRight className="w-5 h-5 stroke-[2.3]" />
                    )}
                  </TactileIconBadge>
                  <div className="min-w-0">
                    <DialogTitle className="text-base sm:text-lg font-black tracking-tight">
                      {settlingItem.type === "receivable" ? "Terima Pembayaran" : "Bayar Utang"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                      {settlingItem.person_name} · {settlingItem.title}
                    </DialogDescription>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSettlingItem(null)}
                  disabled={isSettling}
                  aria-label="Tutup dialog"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
                >
                  <X className="w-4 h-4 stroke-[2.3]" />
                </button>
              </div>

              <div className="overflow-y-auto px-5 py-3 sm:px-6 flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[var(--foreground)]">
                    Nominal Dibayar (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={settleAmountInput}
                    onChange={(e) => setSettleAmountInput(e.target.value.replace(/[^0-9]/g, ""))}
                    className="h-11 rounded-xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3.5 text-base font-black tabular-nums text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[#E85024]"
                  />
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    Bisa diisi sebagian untuk cicilan, atau biarkan penuh untuk langsung lunas.
                  </p>
                </div>

                {/* Record Transaction Toggle + Account Picker */}
                <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Wallet2 className="w-4 h-4 text-[#E85024] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--foreground)]">
                          {settlingItem.type === "receivable"
                            ? "Masukkan ke saldo rekening"
                            : "Potong saldo rekening"}
                        </p>
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          Otomatis tercatat di riwayat transaksi
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={recordTx}
                      disabled={bankAccounts.length === 0}
                      onClick={() => setRecordTx((prev) => !prev)}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-40",
                        recordTx ? "bg-[#5BB82A]" : "bg-stone-300 dark:bg-slate-700"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform",
                          recordTx ? "translate-x-5.5" : "translate-x-1"
                        )}
                      />
                    </button>
                  </div>

                  {recordTx && bankAccounts.length > 0 && (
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
                              <p className="text-[11px] font-bold truncate leading-tight">
                                {acc.name}
                              </p>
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
                </div>

                {settleError && (
                  <p
                    role="alert"
                    className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400"
                  >
                    {settleError}
                  </p>
                )}
              </div>

              <div className="p-5 pt-2 sm:px-6 bg-[var(--surface-card)] border-t border-[var(--card-border)]">
                <button
                  type="button"
                  onClick={handleConfirmSettle}
                  disabled={isSettling}
                  className="w-full min-h-11 rounded-full bg-[#E85024] hover:bg-[#D44319] active:scale-[0.98] text-white text-sm font-black flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {isSettling ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                      <span>Konfirmasi Pelunasan</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
