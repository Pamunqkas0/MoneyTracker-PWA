"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addUpcomingBill, updateUpcomingBill, deleteUpcomingBill } from "@/app/actions";
import type { UpcomingBillRow } from "@/lib/supabase/types";
import type { AvailableTransactionCategories } from "@/lib/supabase/queries";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import {
  Loader2,
  Trash2,
  X,
  Plus,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ChevronDown,
} from "lucide-react";
import { AnimatedEmoji } from "@/components/ui/animated-emoji";
import { cn, formatCurrency } from "@/lib/utils";

interface BillDialogProps {
  bill: UpcomingBillRow | null; // null for add mode
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableCategories?: AvailableTransactionCategories;
}

const BILL_PRESETS = [
  { name: "Langganan AI", emoji: "🤖", category: "bills", suggestedAmount: 300000 },
  { name: "Netflix", emoji: "🎬", category: "entertainment", suggestedAmount: 54000 },
  { name: "Spotify", emoji: "🎧", category: "entertainment", suggestedAmount: 54990 },
  { name: "YouTube Premium", emoji: "▶️", category: "entertainment", suggestedAmount: 69000 },
  { name: "iCloud+ / Cloud", emoji: "☁️", category: "bills", suggestedAmount: 49000 },
  { name: "Internet / Wi-Fi", emoji: "🌐", category: "bills", suggestedAmount: 350000 },
  { name: "Listrik / PLN", emoji: "⚡", category: "utilities", suggestedAmount: 250000 },
  { name: "Cicilan / Kredit", emoji: "💳", category: "debt", suggestedAmount: 0 },
  { name: "Sewa / Kos", emoji: "🏠", category: "housing", suggestedAmount: 0 },
];

const FLUENT_EMOJI_CHOICES = [
  "🤖", "✨", "🧠", "💻", "🎧",
  "🎬", "▶️", "☁️", "🌐", "⚡",
  "💳", "🏠", "📱", "🎮", "🛡️",
  "💧", "🚀", "💎", "📦", "📄",
];

export function BillDialog({ bill, open, onOpenChange, availableCategories }: BillDialogProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);

  const quickPresets = useMemo(() => {
    const customExpense = (availableCategories?.expense || [])
      .filter((c) => !c.is_system)
      .map((c) => ({
        name: c.name,
        emoji: c.emoji || "✨",
        category: c.slug,
        suggestedAmount: 0,
      }));

    const seen = new Set<string>();
    const merged: typeof BILL_PRESETS = [];
    for (const item of [...customExpense, ...BILL_PRESETS]) {
      const key = item.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
    return merged;
  }, [availableCategories]);

  const [formData, setFormData] = useState({
    name: "",
    amount: "",
    due_date: "",
    category: "tagihan",
    emoji: "📄",
  });

  // Reset or populate form when dialog opens
  useEffect(() => {
    if (open) {
      setError(null);
      setIsSuccess(false);
      if (bill) {
        setFormData({
          name: bill.name,
          amount: bill.amount.toString(),
          due_date: bill.due_date,
          category: bill.category,
          emoji: bill.emoji,
        });
      } else {
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        setFormData({
          name: "",
          amount: "",
          due_date: nextWeek.toISOString().slice(0, 10),
          category: "tagihan",
          emoji: "📄",
        });
      }
    }
  }, [open, bill]);

  const handleAmountChange = (value: string) => {
    const raw = value.replace(/[^0-9]/g, "");
    setFormData((prev) => ({ ...prev, amount: raw }));
  };

  const handleAddQuickAmount = (val: number) => {
    const current = Number(formData.amount) || 0;
    const updated = current + val;
    setFormData((prev) => ({ ...prev, amount: String(updated) }));
  };

  const handleSelectPreset = (preset: (typeof BILL_PRESETS)[0]) => {
    setFormData((prev) => ({
      ...prev,
      name: preset.name,
      emoji: preset.emoji,
      category: preset.category,
      amount: !prev.amount && preset.suggestedAmount > 0 ? String(preset.suggestedAmount) : prev.amount,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const values = {
      name: formData.name.trim(),
      amount: Number(formData.amount.replace(/[^0-9]/g, "")),
      due_date: formData.due_date,
      category: formData.category,
      emoji: formData.emoji || "📄",
    };

    if (!values.name || !values.amount || !values.due_date) {
      setError("Mohon lengkapi nama tagihan, nominal, dan tanggal jatuh tempo.");
      setLoading(false);
      return;
    }

    try {
      let res;
      if (bill) {
        res = await updateUpcomingBill(bill.id, values);
      } else {
        res = await addUpcomingBill(values);
      }

      if (!res.success) {
        throw new Error(res.error || "Gagal menyimpan tagihan.");
      }

      if (typeof window !== "undefined" && window.navigator?.vibrate) {
        window.navigator.vibrate([30, 50, 30]);
      }

      setLoading(false);
      setIsSuccess(true);
      router.refresh();

      setTimeout(() => {
        setIsSuccess(false);
        onOpenChange(false);
      }, 1600);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!bill || !window.confirm(`Apakah Anda yakin ingin menghapus tagihan "${bill.name}"?`)) return;

    setDeleting(true);
    setError(null);
    try {
      const res = await deleteUpcomingBill(bill.id);
      if (!res.success) {
        throw new Error(res.error || "Gagal menghapus tagihan.");
      }
      onOpenChange(false);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleClose = (v: boolean) => {
    if (!v) {
      setError(null);
      setIsSuccess(false);
      setEmojiPickerOpen(false);
    }
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        hideClose
        className="p-0 overflow-hidden flex flex-col max-h-[90svh] sm:max-h-[86vh] h-auto rounded-t-[32px] sm:rounded-[36px] bg-[var(--surface-card)] border border-[var(--card-border)] shadow-2xl max-w-lg w-full"
      >
        {/* Dynamic Header (Fixed Top) */}
        <div className="p-5 sm:p-6 pb-3 shrink-0 border-b border-[var(--card-border)]">
          {/* Grab Handle Bar (khusus mobile) */}
          <div className="w-12 h-1.5 bg-[var(--surface-muted)] rounded-full mx-auto mb-3 sm:hidden" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <TactileIconBadge size="md" variant="peach" className="text-xl">
                <AnimatedEmoji emoji={formData.emoji || "📄"} size={22} />
              </TactileIconBadge>
              <div>
                <DialogTitle className="text-lg sm:text-xl font-extrabold text-[var(--foreground)] tracking-tight">
                  {isSuccess
                    ? "Tagihan Disimpan"
                    : bill
                      ? "Edit Tagihan"
                      : "Tagihan Baru"}
                </DialogTitle>
                <DialogDescription className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {isSuccess
                    ? "Tagihan tersimpan"
                    : bill
                      ? "Ubah detail tagihan"
                      : "Catat tagihan rutin"}
                </DialogDescription>
              </div>
            </div>

            {/* Tombol Tutup Bulat */}
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="w-9 h-9 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--surface-inset)] active:scale-95 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--foreground)] transition-all cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <AnimatePresence mode="wait">
          {isSuccess ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center py-10 px-5 sm:px-7 gap-4 text-center"
            >
              <div className="relative flex h-16 w-16 items-center justify-center">
                <span className="absolute inset-0 rounded-full bg-[#D8F5A2]/60 dark:bg-emerald-500/30 animate-ping" />
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D8F5A2] dark:bg-emerald-950/60 text-stone-900 dark:text-emerald-300 shadow-sm border border-emerald-500/20">
                  <CheckCircle2 className="h-8 w-8 text-stone-800 dark:text-emerald-300" />
                </div>
              </div>
              <div className="space-y-1.5 px-2">
                <p className="text-lg font-bold text-[#18181B] dark:text-slate-100">
                  {bill ? "Perubahan Disimpan!" : "Tagihan Ditambahkan!"}
                </p>
                <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Tagihan <span className="font-bold text-[#18181B] dark:text-slate-100">{formData.name}</span> sebesar{" "}
                  <span className="font-bold text-[#18181B] dark:text-slate-100 tabular-nums">
                    {formatCurrency(Number(formData.amount) || 0)}
                  </span>{" "}
                  telah tercatat.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={handleSubmit}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col flex-1 min-h-0 overflow-hidden"
            >
              {/* Scrollable Form Content */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 sm:px-7 py-2 space-y-4 custom-scrollbar">
                {error && (
                  <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setError(null)}
                      className="text-stone-400 hover:text-stone-600 dark:hover:text-slate-300 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* 1. Nominal Tagihan Hero Box */}
                <div className="bg-[#FAF8F5] dark:bg-slate-800/50 rounded-3xl p-4 sm:p-5 border border-black/[0.04] dark:border-slate-800 shadow-2xs flex flex-col gap-2.5 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 dark:text-slate-400">
                      Nominal Tagihan
                    </span>
                    <span className="bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl shadow-2xs font-extrabold text-[11px] sm:text-xs text-stone-600 dark:text-slate-300 border border-black/[0.02] dark:border-slate-700">
                      IDR (Rp)
                    </span>
                  </div>

                  {/* Input Angka Besar */}
                  <div className="flex items-baseline justify-end gap-2 py-1 min-h-[56px]">
                    <span className="text-2xl sm:text-3xl font-black text-stone-300 dark:text-slate-600 select-none pb-0.5">
                      Rp
                    </span>
                    <input
                      id="bill-amount-input"
                      inputMode="numeric"
                      placeholder="0"
                      value={formData.amount ? Number(formData.amount).toLocaleString("id-ID") : ""}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      className={cn(
                        "w-full text-right font-black text-[#18181B] dark:text-slate-100 tracking-tight bg-transparent border-none outline-none focus:outline-none focus:ring-0 p-0 m-0 tabular-nums placeholder:text-stone-300 dark:placeholder:text-slate-600 cursor-text leading-tight",
                        formData.amount.length > 10
                          ? "!text-2xl sm:!text-3xl"
                          : formData.amount.length > 7
                            ? "!text-3xl sm:!text-4xl"
                            : "!text-4xl sm:!text-5xl"
                      )}
                    />
                  </div>

                  {/* Quick Amount Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-1 max-w-full">
                    {[
                      { label: "+50 rb", val: 50000 },
                      { label: "+100 rb", val: 100000 },
                      { label: "+250 rb", val: 250000 },
                      { label: "+500 rb", val: 500000 },
                      { label: "+1 jt", val: 1000000 },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => handleAddQuickAmount(chip.val)}
                        className="bg-white dark:bg-slate-800 hover:bg-[#FAD170]/40 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-300 font-bold text-[11px] px-3 py-1.5 rounded-full border border-black/[0.03] dark:border-slate-700 shadow-2xs hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0 select-none"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Preset Cepat Tagihan */}
                <div className="space-y-2 pt-1">
                  <Label className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider block">
                    Pilihan Kategori Cepat
                  </Label>
                  <div className="grid grid-cols-4 gap-2">
                    {quickPresets.map((preset) => {
                      const isSelected =
                        formData.name.trim().toLowerCase() === preset.name.trim().toLowerCase() ||
                        (formData.emoji === preset.emoji && formData.category === preset.category);
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={cn(
                            "flex flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center transition-all duration-150 select-none cursor-pointer min-h-[64px] border",
                            isSelected
                              ? "bg-gradient-to-b from-orange-50/60 dark:from-orange-950/30 to-white dark:to-slate-800 ring-2 ring-[#E85024] shadow-md shadow-orange-500/10 -translate-y-0.5 border-[#E85024]/40 font-bold"
                              : "bg-white dark:bg-slate-800/70 hover:bg-stone-50/80 dark:hover:bg-slate-800 border-black/[0.04] dark:border-slate-700/60 shadow-xs hover:-translate-y-0.5 text-stone-700 dark:text-slate-300"
                          )}
                        >
                          <AnimatedEmoji emoji={preset.emoji} size={22} />
                          <span className={cn("text-[10px] leading-tight truncate w-full px-0.5", isSelected ? "text-[#18181B] dark:text-slate-100 font-bold" : "text-stone-600 dark:text-slate-300 font-medium")}>
                            {preset.name.split("/")[0].trim()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Input Nama & Pemilih Emoji 3D Fluent */}
                <div className="space-y-3 pt-1">
                  <div className="flex gap-2.5">
                    <div className="space-y-1.5 w-[82px] shrink-0">
                      <Label className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider">
                        Ikon 3D
                      </Label>
                      <button
                        type="button"
                        onClick={() => setEmojiPickerOpen((prev) => !prev)}
                        aria-label="Pilih ikon 3D"
                        aria-expanded={emojiPickerOpen}
                        className={cn(
                          "w-full h-12 rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] flex items-center justify-center gap-1 transition-all cursor-pointer active:scale-95",
                          emojiPickerOpen && "ring-2 ring-[#E85024] border-[#E85024]/50"
                        )}
                      >
                        <AnimatedEmoji emoji={formData.emoji || "📄"} size={24} />
                        <ChevronDown
                          className={cn(
                            "w-3.5 h-3.5 text-[var(--text-secondary)] transition-transform",
                            emojiPickerOpen && "rotate-180 text-[#E85024]"
                          )}
                        />
                      </button>
                    </div>
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <Label htmlFor="bill-name" className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider">
                        Nama Tagihan
                      </Label>
                      <Input
                        id="bill-name"
                        value={formData.name}
                        onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                        placeholder="Mis. Listrik PLN, Wi-Fi…"
                        className="h-12 text-sm rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/60 border-black/[0.06] dark:border-slate-700 text-[#18181B] dark:text-slate-100 font-medium px-4 focus-visible:ring-2 focus-visible:ring-black/10 dark:focus-visible:ring-white/10 focus-visible:bg-white dark:focus-visible:bg-slate-800 transition-all shadow-2xs placeholder:text-stone-400 dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  {/* Grid Pemilih 3D Fluent Emoji */}
                  {emojiPickerOpen && (
                    <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-3 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)]">
                        <span>Pilih Ikon 3D Fluent</span>
                        <button
                          type="button"
                          onClick={() => setEmojiPickerOpen(false)}
                          className="text-[#E85024] hover:underline cursor-pointer"
                        >
                          Selesai
                        </button>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {FLUENT_EMOJI_CHOICES.map((em) => {
                          const active = formData.emoji === em;
                          return (
                            <button
                              key={em}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, emoji: em }));
                                setEmojiPickerOpen(false);
                              }}
                              className={cn(
                                "h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer border active:scale-95",
                                active
                                  ? "bg-[var(--surface-card)] border-[#E85024] ring-2 ring-[#E85024]/30 shadow-2xs"
                                  : "bg-[var(--surface-card)]/70 border-[var(--card-border)] hover:bg-[var(--surface-card)]"
                              )}
                            >
                              <AnimatedEmoji emoji={em} size={24} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 4. Tanggal Jatuh Tempo */}
                  <div className="space-y-1.5">
                    <Label htmlFor="bill-due-date" className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider">
                      Jatuh Tempo
                    </Label>
                    <Input
                      id="bill-due-date"
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData((prev) => ({ ...prev, due_date: e.target.value }))}
                      className="h-12 text-sm rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/60 border-black/[0.06] dark:border-slate-700 text-[#18181B] dark:text-slate-100 font-semibold px-4 focus-visible:ring-2 focus-visible:ring-black/10 dark:focus-visible:ring-white/10 focus-visible:bg-white dark:focus-visible:bg-slate-800 transition-all shadow-2xs w-full cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Fixed Pinned Footer Action */}
              <div className="p-4 sm:p-6 pt-3 pb-5 sm:pb-6 shrink-0 bg-white dark:bg-slate-900 border-t border-black/[0.04] dark:border-slate-800 flex gap-2.5">
                {bill && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={loading || deleting}
                    className="h-12 px-5 rounded-full font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 cursor-pointer text-sm flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] shrink-0"
                  >
                    {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 stroke-[2.2]" />}
                    <span>Hapus</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading || deleting}
                  className="flex-1 rounded-full bg-gradient-to-r from-[#FF5C28] to-[#E85024] hover:from-[#e84d1a] hover:to-[#d44319] text-white font-extrabold py-3.5 sm:py-4 text-sm sm:text-base shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> <span>Menyimpan…</span></>
                  ) : (
                    <>{bill ? <Receipt className="h-4 w-4 stroke-[2.5]" /> : <Plus className="h-4 w-4 stroke-[2.5]" />} <span>{bill ? "Simpan Perubahan" : "Simpan Tagihan"}</span></>
                  )}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
