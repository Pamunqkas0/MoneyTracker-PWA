"use client";

import { useState, useEffect, startTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  CheckCircle2,
  Landmark,
  Wallet2,
  Banknote,
  ChevronRight,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  PencilLine,
  Trash2,
  X,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BANK_PRESETS } from "@/lib/mock-data";
import { formatCurrency, cn, resolveLogoUrl } from "@/lib/utils";
import {
  addBankAccount,
  updateBankAccount,
  updateBankAccountBalance,
  deleteBankAccount,
} from "@/app/actions";
import type { BankAccountType, BankPreset } from "@/lib/types";
import type { BankAccountRow } from "@/lib/supabase/types";
import { usePrivacy } from "@/hooks/use-privacy";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";

/* ── Add-account schema ────────────────────────────────── */
const addSchema = z.object({
  presetId: z.string().min(1, "Pilih jenis rekening"),
  nickname: z.string().min(2, "Nama min. 2 karakter").max(30),
  accountNumber: z.string().max(20).optional(),
  initialBalance: z.number().min(0, "Saldo tidak boleh negatif"),
});
type AddFormValues = z.infer<typeof addSchema>;

/* ── Type icon helper ──────────────────────────────────── */
function TypeIcon({ type, size = 14 }: { type: BankAccountType; size?: number }) {
  const cls = `shrink-0`;
  if (type === "bank") return <Landmark className={cls} style={{ width: size, height: size }} />;
  if (type === "ewallet") return <Wallet2 className={cls} style={{ width: size, height: size }} />;
  return <Banknote className={cls} style={{ width: size, height: size }} />;
}

/* ── Single account card ───────────────────────────────── */
function AccountCard({ account, hidden }: { account: BankAccountRow; hidden: boolean }) {
  const isImgLogo = account.logo?.startsWith("/");

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="relative shrink-0 w-60 sm:w-64 h-[140px] sm:h-[150px] rounded-2xl overflow-hidden cursor-pointer group snap-start border-0 transition-all duration-300 text-white"
      style={{
        background: `linear-gradient(135deg, color-mix(in srgb, ${account.gradient[0]} 90%, #1e1e2f), color-mix(in srgb, ${account.gradient[1]} 60%, #0b0b12))`,
      }}
    >
      {/* Decorative background elements for credit card look */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-20 h-20 bg-black/20 rounded-full blur-xl -ml-4 -mb-4 pointer-events-none" />

      {/* Circle watermark (subtle) */}
      <div className="absolute -right-6 -bottom-6 h-24 w-24 rounded-full border-[1.5px] border-white/10 pointer-events-none opacity-50" />
      <div className="absolute -right-2 -bottom-2 h-16 w-16 rounded-full border border-white/5 pointer-events-none opacity-50" />

      <div className="relative h-full p-4 flex flex-col justify-between z-10">
        {/* Top row */}
        <div className="flex items-start justify-between gap-2">
          {/* Fake credit card chip */}
          <div className="w-8 h-6 bg-yellow-500/30 rounded border border-yellow-300/40 flex items-center justify-center overflow-hidden relative shadow-sm">
             <div className="absolute inset-0 bg-gradient-to-br from-yellow-200/20 to-transparent"></div>
             <div className="w-full h-px bg-yellow-300/30 absolute top-1/2"></div>
             <div className="h-full w-px bg-yellow-300/30 absolute left-[30%]"></div>
             <div className="h-full w-px bg-yellow-300/30 absolute right-[30%]"></div>
          </div>

          {/* Logo Bank */}
          {isImgLogo ? (
            <div className="bg-white/95 p-1 rounded-md flex items-center justify-center w-9 h-6 shadow-sm shrink-0">
              <img src={resolveLogoUrl(account.logo)} alt={account.bank_name} width={32} height={20} loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
            </div>
          ) : (
            <span className="text-xl leading-none shrink-0 drop-shadow-sm">{account.logo}</span>
          )}
        </div>

        {/* Middle row: Balance (Card Number style) */}
        <div className="mt-2 mb-1">
          <p className="text-xl sm:text-2xl font-black text-white tracking-wider tabular-nums font-mono drop-shadow-md">
            {hidden ? "•••• •••• ••••" : formatCurrency(account.balance, true)}
          </p>
        </div>

        {/* Bottom row */}
        <div className="flex items-end justify-between gap-2 w-full mt-auto">
          <div className="min-w-0 flex flex-col">
            <span className="text-[8px] sm:text-[9px] text-white/60 uppercase tracking-widest mb-0.5">Card Holder</span>
            <p className="text-[10px] sm:text-xs font-semibold text-white/95 truncate uppercase tracking-wide">
              {account.name}
            </p>
          </div>
          <div className="flex flex-col items-end shrink-0">
            <span className="text-[8px] sm:text-[9px] text-white/60 uppercase tracking-widest mb-0.5 text-right">{account.bank_name}</span>
            <div className="flex items-center gap-1 text-[9px] sm:text-[10px] text-white/90 font-medium bg-black/20 px-1.5 py-0.5 rounded backdrop-blur-md">
              <TypeIcon type={account.type as BankAccountType} size={10} />
              {account.account_number ? (
                <span className="tracking-widest">··{account.account_number.slice(-4)}</span>
              ) : (
                <span className="capitalize">{account.type}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function findPresetForAccount(account?: BankAccountRow | null): BankPreset {
  if (!account) return BANK_PRESETS[0];

  const lowerBank = (account.bank_name || "").trim().toLowerCase();
  const lowerName = (account.name || "").trim().toLowerCase();

  const matchFull = BANK_PRESETS.find(
    (p) => p.fullName.toLowerCase() === lowerBank || p.name.toLowerCase() === lowerBank
  );
  if (matchFull) return matchFull;

  const matchName = BANK_PRESETS.find(
    (p) => p.name.toLowerCase() === lowerName || p.fullName.toLowerCase() === lowerName
  );
  if (matchName) return matchName;

  if (account.logo) {
    const matchLogo = BANK_PRESETS.find((p) => p.logo === account.logo);
    if (matchLogo) return matchLogo;
  }

  const matchType = BANK_PRESETS.find((p) => p.type === account.type);
  if (matchType) return matchType;

  return BANK_PRESETS[0];
}

/* ── Edit-account schema ───────────────────────────────── */
const editSchema = z.object({
  presetId: z.string().min(1, "Pilih jenis rekening"),
  nickname: z.string().min(2, "Nama min. 2 karakter").max(30),
  accountNumber: z.string().max(25).optional(),
  balance: z.number().min(0, "Saldo tidak boleh negatif"),
});
type EditFormValues = z.infer<typeof editSchema>;

const RECONCILIATION_EXPENSE_CATEGORIES = [
  { slug: "other", label: "Lainnya / Penyesuaian" },
  { slug: "food", label: "Makanan" },
  { slug: "transport", label: "Transport" },
  { slug: "bills", label: "Tagihan" },
  { slug: "shopping", label: "Belanja" },
] as const;

const RECONCILIATION_INCOME_CATEGORIES = [
  { slug: "other", label: "Lainnya / Penyesuaian" },
  { slug: "salary", label: "Gaji & Bonus" },
  { slug: "investment", label: "Investasi" },
  { slug: "gift", label: "Hadiah" },
] as const;

/* ── Edit-account dialog ───────────────────────────────── */
export function EditAccountDialog({
  account,
  open,
  onOpenChange,
  onSuccess,
  onDeleted,
}: {
  account: BankAccountRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  onDeleted?: () => void;
}) {
  const router = useRouter();
  const [rawBalance, setRawBalance] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [activeCategoryTab, setActiveCategoryTab] = useState<"bank" | "ewallet" | "cash">("bank");
  const [recordAsTransaction, setRecordAsTransaction] = useState(true);
  const [reconciliationNote, setReconciliationNote] = useState("");
  const [reconciliationCategory, setReconciliationCategory] = useState("other");
  const [recordedReconciliation, setRecordedReconciliation] = useState<{
    recorded: boolean;
    delta: number;
    type: "income" | "expense";
    amount: number;
    transactionName: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      balance: 0,
      presetId: "",
      nickname: "",
      accountNumber: "",
    },
  });

  const selectedPresetId = watch("presetId");
  const selectedPreset = BANK_PRESETS.find((p) => p.id === selectedPresetId);
  const previousBalance = account ? Math.max(0, Math.trunc(Number(account.balance) || 0)) : 0;
  const currentInputBalance = rawBalance === "" ? 0 : Math.max(0, Math.trunc(Number(rawBalance) || 0));
  const balanceDelta = account ? currentInputBalance - previousBalance : 0;
  const reconciliationCategories =
    balanceDelta < 0 ? RECONCILIATION_EXPENSE_CATEGORIES : RECONCILIATION_INCOME_CATEGORIES;

  useEffect(() => {
    if (!account || !open) {
      setRawBalance("");
      setErrorMsg("");
      setShowDeleteConfirm(false);
      setIsSuccess(false);
      setIsLoading(false);
      setIsDeleting(false);
      setRecordAsTransaction(true);
      setReconciliationNote("");
      setReconciliationCategory("other");
      setRecordedReconciliation(null);
      return;
    }

    const matchedPreset = findPresetForAccount(account);
    const balanceNum = Math.max(0, Math.trunc(Number(account.balance) || 0));

    reset({
      presetId: matchedPreset.id,
      nickname: account.name || matchedPreset.name,
      accountNumber: account.account_number || "",
      balance: balanceNum,
    });
    setRawBalance(String(balanceNum));
    setActiveCategoryTab(matchedPreset.type as "bank" | "ewallet" | "cash");
    setErrorMsg("");
    setShowDeleteConfirm(false);
    setRecordAsTransaction(true);
    setReconciliationNote("");
    setReconciliationCategory("other");
    setRecordedReconciliation(null);
  }, [account, open, reset]);

  useEffect(() => {
    if (!reconciliationCategories.some((item) => item.slug === reconciliationCategory)) {
      setReconciliationCategory("other");
    }
  }, [reconciliationCategories, reconciliationCategory]);

  const handleBalanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    setRawBalance(raw);
    setValue("balance", Number(raw), { shouldValidate: !!raw });
  };

  const handleAddQuickAmount = (val: number) => {
    const current = Number(rawBalance) || 0;
    const updated = current + val;
    setRawBalance(String(updated));
    setValue("balance", updated, { shouldValidate: true });
  };

  const onSubmit = async (data: EditFormValues) => {
    if (!account) return;

    setIsLoading(true);
    setErrorMsg("");

    const preset = BANK_PRESETS.find((p) => p.id === data.presetId);
    if (!preset) {
      setErrorMsg("Pilih jenis rekening terlebih dahulu");
      setIsLoading(false);
      return;
    }

    try {
      const result = await updateBankAccount({
        id: account.id,
        name: data.nickname,
        bank_name: preset.fullName,
        type: preset.type as "bank" | "ewallet" | "cash",
        account_number: data.accountNumber || null,
        balance: data.balance,
        color: preset.color,
        logo: preset.logo,
        gradient: preset.gradient,
        recordAsTransaction,
        reconciliationNote,
        reconciliationCategory,
      });

      if (!result.success) {
        setErrorMsg(result.error || "Gagal memperbarui rekening");
        setIsLoading(false);
        return;
      }

      if (typeof window !== "undefined" && window.navigator?.vibrate) {
        window.navigator.vibrate([30, 50, 30]);
      }

      setRecordedReconciliation(result.reconciliation ?? null);
      startTransition(() => {
        router.refresh();
      });

      setIsLoading(false);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onOpenChange(false);
        if (onSuccess) onSuccess();
      }, 1200);
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan. Coba lagi.");
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!account) return;

    setIsDeleting(true);
    setErrorMsg("");

    try {
      const result = await deleteBankAccount(account.id);
      if (!result.success) {
        setErrorMsg(result.error || "Gagal menghapus rekening");
        setIsDeleting(false);
        return;
      }

      if (typeof window !== "undefined" && window.navigator?.vibrate) {
        window.navigator.vibrate([40, 60]);
      }

      setIsDeleting(false);
      onOpenChange(false);
      if (onDeleted) onDeleted();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat menghapus rekening.");
      setIsDeleting(false);
    }
  };

  const handleClose = (v: boolean) => {
    if (!v) {
      setErrorMsg("");
      setShowDeleteConfirm(false);
      setIsSuccess(false);
    }
    onOpenChange(v);
  };

  const filteredPresets = BANK_PRESETS.filter((p) => p.type === activeCategoryTab);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        hideClose
        className="p-0 overflow-hidden flex flex-col max-h-[90svh] sm:max-h-[86vh] h-auto rounded-t-[36px] sm:rounded-[36px] bg-white dark:bg-slate-900 border border-black/[0.04] dark:border-slate-800 shadow-2xl max-w-lg w-full"
      >
        {/* Dynamic Header */}
        <div className="p-5 sm:p-6 pb-3 shrink-0">
          <div className="w-12 h-1.5 bg-stone-200 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <TactileIconBadge size="md" variant="yellow" className="text-xl">
                <PencilLine className="h-5 w-5 stroke-[2.2]" />
              </TactileIconBadge>
              <div>
                <DialogTitle className="text-lg sm:text-xl font-bold text-[#18181B] dark:text-slate-100 tracking-tight">
                  {isSuccess ? "Tersimpan" : "Edit Rekening"}
                </DialogTitle>
                <DialogDescription className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                  {isSuccess
                    ? "Perubahan berhasil disimpan"
                    : "Ubah data rekening dan saldo"}
                </DialogDescription>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleClose(false)}
              className="w-9 h-9 rounded-full bg-stone-100/90 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 active:scale-95 flex items-center justify-center text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100 transition-all cursor-pointer shrink-0"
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
                <p className="text-lg font-bold text-[#18181B] dark:text-slate-100">Rekening Diperbarui</p>
                <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Saldo rekening <span className="font-bold text-[#18181B] dark:text-slate-100">{watch("nickname")}</span> kini{" "}
                  <span className="font-bold text-[#18181B] dark:text-slate-100 tabular-nums">
                    {formatCurrency(Number(rawBalance) || 0)}
                  </span>.
                </p>
                {recordedReconciliation?.recorded && (
                  <p className="inline-flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 px-3 py-1 text-[11px] font-semibold text-stone-700 dark:text-slate-300">
                    Selisih {recordedReconciliation.type === "expense" ? "pengeluaran" : "pemasukan"}{" "}
                    {formatCurrency(recordedReconciliation.amount)} dicatat ke riwayat transaksi
                  </p>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={handleSubmit(onSubmit)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col flex-1 min-h-0 overflow-hidden"
            >
              {/* Scrollable Form Content */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 sm:px-7 py-2 space-y-4 custom-scrollbar">
                {errorMsg && (
                  <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-red-600 dark:text-red-400 font-medium">{errorMsg}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setErrorMsg("")}
                      className="text-stone-400 hover:text-stone-600 dark:hover:text-slate-300 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* 1. Saldo Box (Hero Bento Number Card) */}
                <div className="bg-[#FAF8F5] dark:bg-slate-800/50 rounded-3xl p-4 sm:p-5 border border-black/[0.04] dark:border-slate-800 shadow-2xs flex flex-col gap-2.5 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 dark:text-slate-400">
                      Saldo Rekening
                    </span>
                    <span className="bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl shadow-2xs font-extrabold text-[11px] sm:text-xs text-stone-600 dark:text-slate-300 border border-black/[0.02] dark:border-slate-700">
                      IDR
                    </span>
                  </div>

                  {/* Input Angka Besar */}
                  <div className="flex items-baseline justify-end gap-2 py-1 min-h-[56px]">
                    <span className="text-2xl sm:text-3xl font-black text-stone-300 dark:text-slate-600 select-none pb-0.5">
                      Rp
                    </span>
                    <input
                      id="edit-acc-bal-input"
                      inputMode="numeric"
                      placeholder="0"
                      value={rawBalance ? Number(rawBalance).toLocaleString("id-ID") : ""}
                      onChange={handleBalanceChange}
                      className={cn(
                        "w-full text-right font-black text-[#18181B] dark:text-slate-100 tracking-tight bg-transparent border-none outline-none focus:outline-none focus:ring-0 p-0 m-0 tabular-nums placeholder:text-stone-300 dark:placeholder:text-slate-600 cursor-text leading-tight",
                        rawBalance.length > 10
                          ? "!text-2xl sm:!text-3xl"
                          : rawBalance.length > 7
                            ? "!text-3xl sm:!text-4xl"
                            : "!text-4xl sm:!text-5xl"
                      )}
                    />
                  </div>

                  {/* Quick Amount Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-1 max-w-full">
                    {[
                      { label: "+100 rb", val: 100000 },
                      { label: "+500 rb", val: 500000 },
                      { label: "+1 jt", val: 1000000 },
                      { label: "+5 jt", val: 5000000 },
                      { label: "+10 jt", val: 10000000 },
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
                    <button
                      type="button"
                      onClick={() => {
                        setRawBalance("0");
                        setValue("balance", 0, { shouldValidate: true });
                      }}
                      className="bg-stone-100 dark:bg-slate-700/60 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-500 dark:text-slate-400 font-bold text-[11px] px-2.5 py-1.5 rounded-full border border-black/[0.03] dark:border-slate-700 shadow-2xs hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0 select-none"
                      title="Reset Saldo ke Nol"
                    >
                      Reset 0
                    </button>
                  </div>

                  {errors.balance && (
                    <p className="text-[11px] text-[#E85024] font-medium mt-1">{errors.balance.message}</p>
                  )}

                  {account && balanceDelta !== 0 && (
                    <div className="mt-1 pt-3 border-t border-black/[0.06] dark:border-slate-700/60 space-y-3">
                      <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-slate-400">
                        <span>
                          Sistem: <strong className="text-stone-700 dark:text-slate-200 tabular-nums">{formatCurrency(previousBalance)}</strong>
                        </span>
                        <span>
                          Baru: <strong className="text-stone-900 dark:text-white tabular-nums">{formatCurrency(currentInputBalance)}</strong>
                        </span>
                      </div>

                      <div
                        className={cn(
                          "rounded-2xl px-3 py-2 text-xs font-bold border",
                          balanceDelta < 0
                            ? "bg-[#FDE8DF] text-[#B83B14] border-[#E85024]/20 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-500/20"
                            : "bg-[#E8F8B8] text-[#2F6810] border-emerald-500/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-500/20"
                        )}
                      >
                        {balanceDelta < 0
                          ? `Selisih Keluar: -${formatCurrency(Math.abs(balanceDelta))} (akan dicatat sebagai Pengeluaran)`
                          : `Selisih Masuk: +${formatCurrency(balanceDelta)} (akan dicatat sebagai Pemasukan)`}
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-stone-700 dark:text-slate-200">
                          Catat selisih ke Riwayat Transaksi
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={recordAsTransaction}
                          onClick={() => setRecordAsTransaction((prev) => !prev)}
                          className={cn(
                            "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
                            recordAsTransaction
                              ? "bg-[#E85024]"
                              : "bg-stone-300 dark:bg-slate-700"
                          )}
                        >
                          <span
                            className={cn(
                              "pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200",
                              recordAsTransaction ? "translate-x-5" : "translate-x-0"
                            )}
                          />
                        </button>
                      </div>

                      {recordAsTransaction && (
                        <div className="space-y-2.5">
                          <div>
                            <Label
                              htmlFor="reconciliation-note"
                              className="text-[11px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wider mb-1 block"
                            >
                              Keterangan / Catatan
                            </Label>
                            <Input
                              id="reconciliation-note"
                              value={reconciliationNote}
                              onChange={(e) => setReconciliationNote(e.target.value)}
                              placeholder="Misal: Lupa catat jajan, biaya admin, parkir..."
                              maxLength={80}
                              className="h-9 rounded-xl bg-white dark:bg-slate-800 border-stone-200/70 dark:border-slate-700 text-xs"
                            />
                          </div>

                          <div>
                            <span className="text-[11px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 block">
                              Kategori Penyesuaian
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {reconciliationCategories.map((cat) => {
                                const selected = reconciliationCategory === cat.slug;
                                return (
                                  <button
                                    key={cat.slug}
                                    type="button"
                                    onClick={() => setReconciliationCategory(cat.slug)}
                                    className={cn(
                                      "rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer",
                                      selected
                                        ? "bg-[#18181B] text-white border-[#18181B] dark:bg-white dark:text-[#18181B] dark:border-white"
                                        : "bg-white dark:bg-slate-800 text-stone-600 dark:text-slate-300 border-stone-200/70 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-slate-700"
                                    )}
                                  >
                                    {cat.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Type/Category Switcher Tabs for Presets */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider block">
                      Jenis Rekening
                    </Label>
                    {selectedPreset && (
                      <span className="text-[11px] font-semibold text-[#E85024] dark:text-orange-400">
                        {selectedPreset.fullName}
                      </span>
                    )}
                  </div>

                  <div className="rounded-full bg-stone-100/80 dark:bg-slate-800/80 p-1 grid grid-cols-3 gap-1 mb-2 w-full border border-black/[0.03] dark:border-slate-700/50">
                    {[
                      { id: "bank" as const, label: "Bank", icon: Landmark },
                      { id: "ewallet" as const, label: "E-Wallet", icon: Wallet2 },
                      { id: "cash" as const, label: "Lainnya", icon: Banknote },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeCategoryTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveCategoryTab(tab.id)}
                          className={cn(
                            "py-2 px-1.5 sm:px-3 rounded-full text-center transition-all duration-150 cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold min-w-0",
                            isActive
                              ? "bg-[#1A1A1A] dark:bg-slate-700 text-white shadow-xs"
                              : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100 font-semibold"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Preset Grid Cards */}
                  <Controller
                    name="presetId"
                    control={control}
                    render={({ field }) => (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[170px] overflow-y-auto p-0.5 custom-scrollbar">
                        {filteredPresets.map((preset) => {
                          const isSelected = field.value === preset.id;
                          const isImgLogo = preset.logo?.startsWith("/");
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                field.onChange(preset.id);
                              }}
                              className={cn(
                                "relative flex flex-col items-center justify-center gap-1.5 rounded-2xl p-2.5 sm:p-3 text-center select-none cursor-pointer min-h-[74px] border transition-all duration-200 min-w-0",
                                isSelected
                                  ? "bg-gradient-to-b from-orange-50/60 dark:from-orange-950/30 to-white dark:to-slate-800 ring-2 ring-[#E85024] shadow-md shadow-orange-500/10 -translate-y-0.5 border-[#E85024]/40"
                                  : "bg-white dark:bg-slate-800/70 hover:bg-stone-50/80 dark:hover:bg-slate-800 border-black/[0.04] dark:border-slate-700/60 shadow-xs hover:-translate-y-0.5"
                              )}
                            >
                              <div
                                className={cn(
                                  "w-8 h-8 rounded-xl bg-white dark:bg-slate-900 shadow-2xs flex items-center justify-center p-1 shrink-0 overflow-hidden border border-black/[0.02] dark:border-slate-800",
                                  isSelected ? "ring-1 ring-[#E85024]/30" : ""
                                )}
                              >
                                {isImgLogo ? (
                                  <img src={resolveLogoUrl(preset.logo)} alt={preset.name} width={24} height={24} loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
                                ) : (
                                  <span className="text-base leading-none">{preset.logo}</span>
                                )}
                              </div>
                              <span className="text-[11px] font-bold text-[#18181B] dark:text-slate-100 truncate w-full px-0.5">
                                {preset.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  />
                  {errors.presetId && (
                    <p className="text-[11px] text-[#E85024] font-medium mt-1">{errors.presetId.message}</p>
                  )}
                </div>

                {/* 3. Nickname & Account Number Fields */}
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-acc-nick" className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider">
                      Nama Rekening
                    </Label>
                    <Input
                      id="edit-acc-nick"
                      placeholder="Mis. BCA Utama"
                      className="h-12 text-sm rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/60 border-black/[0.06] dark:border-slate-700 text-[#18181B] dark:text-slate-100 font-medium px-4 focus-visible:ring-2 focus-visible:ring-black/10 dark:focus-visible:ring-white/10 focus-visible:bg-white dark:focus-visible:bg-slate-800 transition-all shadow-2xs placeholder:text-stone-400 dark:placeholder:text-slate-500"
                      {...register("nickname")}
                    />
                    {errors.nickname && (
                      <p className="text-[11px] text-[#E85024] font-medium">{errors.nickname.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="edit-acc-num" className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider">
                        No. Rekening
                      </Label>
                      <span className="text-[10px] text-stone-400 dark:text-slate-500 font-medium">Opsional</span>
                    </div>
                    <Input
                      id="edit-acc-num"
                      placeholder="Mis. 1234567890"
                      maxLength={25}
                      className="h-12 text-sm rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/60 border-black/[0.06] dark:border-slate-700 text-[#18181B] dark:text-slate-100 font-medium px-4 focus-visible:ring-2 focus-visible:ring-black/10 dark:focus-visible:ring-white/10 focus-visible:bg-white dark:focus-visible:bg-slate-800 transition-all shadow-2xs placeholder:text-stone-400 dark:placeholder:text-slate-500"
                      {...register("accountNumber")}
                    />
                  </div>
                </div>

                {/* 4. Danger Zone (Hapus Rekening) */}
                <div className="pt-2 border-t border-stone-200/50 dark:border-slate-800">
                  {showDeleteConfirm ? (
                    <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 space-y-2.5">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-rose-700 dark:text-rose-300 font-medium leading-relaxed">
                          Hapus rekening ini? Rekening dengan transaksi aktif tidak bisa dihapus.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 rounded-xl text-xs font-semibold text-stone-600 dark:text-slate-300 hover:bg-stone-200/60 dark:hover:bg-slate-800 cursor-pointer"
                          onClick={() => setShowDeleteConfirm(false)}
                          disabled={isDeleting}
                        >
                          Batal
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="h-8 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer ml-auto"
                          onClick={handleDelete}
                          disabled={isDeleting}
                        >
                          {isDeleting ? (
                            <><Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> Menghapus...</>
                          ) : (
                            <><Trash2 className="w-3.5 h-3.5 mr-1.5" /> Hapus</>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 flex items-center gap-1.5 py-1 px-1 transition-colors cursor-pointer select-none"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus rekening</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 5. Fixed Pinned Footer Submit Button */}
              <div className="p-4 sm:p-6 pt-3 pb-5 sm:pb-6 shrink-0 bg-white dark:bg-slate-900 border-t border-black/[0.04] dark:border-slate-800 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => handleClose(false)}
                  disabled={isLoading || isDeleting}
                  className="rounded-full bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 font-bold py-3.5 sm:py-4 px-5 text-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isLoading || isDeleting}
                  className="flex-1 rounded-full bg-gradient-to-r from-[#FF5C28] to-[#E85024] hover:from-[#e84d1a] hover:to-[#d44319] text-white font-extrabold py-3.5 sm:py-4 text-sm sm:text-base shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> <span>Menyimpan…</span></>
                  ) : (
                    <><PencilLine className="h-4 w-4 stroke-[2.5]" /> <span>Simpan</span></>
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

export const EditBalanceDialog = EditAccountDialog;

/* ── Manage-accounts dialog (Daftar & Kelola Semua Rekening) ── */
export function ManageAccountsDialog({
  open,
  onOpenChange,
  accounts,
  onAddAccount,
  onEditAccount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: BankAccountRow[];
  onAddAccount?: () => void;
  onEditAccount?: (account: BankAccountRow) => void;
}) {
  const totalBalance = accounts.reduce((s, a) => s + (Number(a.balance) || 0), 0);
  const bankCount = accounts.filter((a) => a.type === "bank").length;
  const ewalletCount = accounts.filter((a) => a.type === "ewallet").length;
  const cashCount = accounts.filter((a) => a.type === "cash").length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="p-0 overflow-hidden flex flex-col max-h-[90svh] sm:max-h-[86vh] h-auto rounded-t-[36px] sm:rounded-[36px] bg-white dark:bg-slate-900 border border-black/[0.04] dark:border-slate-800 shadow-2xl max-w-lg w-full"
      >
        {/* Dynamic Header */}
        <div className="p-5 sm:p-6 pb-3 shrink-0">
          <div className="w-12 h-1.5 bg-stone-200 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <TactileIconBadge size="md" variant="blue" className="text-xl">
                <Wallet2 className="h-5 w-5 stroke-[2.2]" />
              </TactileIconBadge>
              <div>
                <DialogTitle className="text-lg sm:text-xl font-bold text-[#18181B] dark:text-slate-100 tracking-tight">
                  Daftar Rekening
                </DialogTitle>
                <DialogDescription className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                  {accounts.length} rekening aktif
                </DialogDescription>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-9 h-9 rounded-full bg-stone-100/90 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 active:scale-95 flex items-center justify-center text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100 transition-all cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Total Saldo Card Banner */}
        <div className="px-5 sm:px-6 pt-1 pb-3 shrink-0">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 text-white shadow-sm relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-white/10 pointer-events-none" />
            <p className="text-[11px] font-bold text-emerald-100 uppercase tracking-wider">Total Saldo</p>
            <p className="text-2xl sm:text-3xl font-black mt-1 tracking-tight tabular-nums font-mono">
              {formatCurrency(totalBalance)}
            </p>
          </div>
        </div>

        {/* Scrollable Account List */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-1 space-y-2.5 custom-scrollbar min-h-0">
          {accounts.length === 0 ? (
            <div className="py-12 text-center text-stone-400 dark:text-slate-500">
              <Landmark className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-semibold">Belum ada rekening</p>
              <p className="text-xs mt-1">Tambahkan rekening untuk mulai mencatat.</p>
            </div>
          ) : (
            accounts.map((account) => {
              const pct = totalBalance > 0 ? Math.round((account.balance / totalBalance) * 100) : 0;
              const isImgLogo = account.logo?.startsWith("/");

              return (
                <div
                  key={account.id}
                  className="flex items-center gap-3 rounded-2xl p-3 bg-stone-50/80 dark:bg-slate-800/60 border border-black/[0.04] dark:border-slate-700/60 hover:bg-stone-100/80 dark:hover:bg-slate-800 transition-all"
                >
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg border border-black/[0.03] dark:border-slate-700/50 overflow-hidden shadow-2xs",
                      isImgLogo ? "bg-white p-1" : "bg-white dark:bg-slate-900"
                    )}
                  >
                    {isImgLogo ? (
                      <img src={resolveLogoUrl(account.logo)} alt={account.name} width={32} height={32} loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span>{account.logo || "💳"}</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-[#18181B] dark:text-slate-100 truncate">
                      {account.name}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-stone-500 dark:text-slate-400">
                      <span className="font-medium text-stone-600 dark:text-slate-300">{account.bank_name}</span>
                      {account.account_number && (
                        <span>&bull; ••{account.account_number.slice(-4)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end shrink-0 text-right">
                    <p className="text-xs sm:text-sm font-black text-[#18181B] dark:text-slate-100 tabular-nums">
                      {formatCurrency(account.balance, true)}
                    </p>
                    <p className="text-[10px] font-semibold text-stone-400 dark:text-slate-500 mt-0.5">{pct}% porsi</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      onEditAccount?.(account);
                    }}
                    className="ml-1 flex h-8 px-2.5 items-center justify-center rounded-xl bg-white dark:bg-slate-700 hover:bg-stone-200/70 dark:hover:bg-slate-600 text-stone-700 dark:text-slate-200 text-xs font-bold gap-1 shadow-2xs transition-all cursor-pointer shrink-0"
                    title={`Edit ${account.name}`}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Pinned Bottom Actions */}
        <div className="p-4 sm:p-6 pt-3 pb-5 sm:pb-6 shrink-0 bg-white dark:bg-slate-900 border-t border-black/[0.04] dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onAddAccount?.();
            }}
            className="w-full rounded-full bg-[#1A1A1A] hover:bg-stone-800 dark:bg-white dark:hover:bg-stone-200 text-white dark:text-stone-900 font-extrabold py-3.5 text-sm shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Tambah Rekening</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Add-account dialog ────────────────────────────────── */
export function AddAccountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [rawBalance, setRawBalance] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeCategoryTab, setActiveCategoryTab] = useState<"bank" | "ewallet" | "cash">("bank");

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<AddFormValues>({
    resolver: zodResolver(addSchema),
    defaultValues: { initialBalance: 0, presetId: "" },
  });

  const selectedPresetId = watch("presetId");
  const selectedPreset = BANK_PRESETS.find((p) => p.id === selectedPresetId);

  const handleBalanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    setRawBalance(raw);
    setValue("initialBalance", Number(raw), { shouldValidate: !!raw });
  };

  const handleAddQuickAmount = (val: number) => {
    const current = Number(rawBalance) || 0;
    const updated = current + val;
    setRawBalance(String(updated));
    setValue("initialBalance", updated, { shouldValidate: true });
  };

  const onSubmit = async (data: AddFormValues) => {
    setIsLoading(true);
    setErrorMsg("");

    const preset = BANK_PRESETS.find((p) => p.id === data.presetId);
    if (!preset) {
      setErrorMsg("Pilih jenis rekening terlebih dahulu");
      setIsLoading(false);
      return;
    }

    try {
      const result = await addBankAccount({
        name: data.nickname,
        bank_name: preset.fullName,
        type: preset.type as "bank" | "ewallet" | "cash",
        account_number: data.accountNumber || undefined,
        balance: data.initialBalance,
        color: preset.color,
        logo: preset.logo,
        gradient: preset.gradient,
      });

      if (!result.success) {
        setErrorMsg(result.error || "Gagal menyimpan rekening");
        setIsLoading(false);
        return;
      }

      if (typeof window !== "undefined" && window.navigator?.vibrate) {
        window.navigator.vibrate([30, 50, 30]);
      }

      setIsLoading(false);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        reset({ initialBalance: 0, presetId: "" });
        setRawBalance("");
        onOpenChange(false);
      }, 1800);
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan. Coba lagi.");
      setIsLoading(false);
    }
  };

  const handleClose = (v: boolean) => {
    if (!v) {
      reset({ initialBalance: 0, presetId: "" });
      setRawBalance("");
      setIsSuccess(false);
      setErrorMsg("");
    }
    onOpenChange(v);
  };

  const filteredPresets = BANK_PRESETS.filter((p) => p.type === activeCategoryTab);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        hideClose
        className="p-0 overflow-hidden flex flex-col max-h-[90svh] sm:max-h-[86vh] h-auto rounded-t-[36px] sm:rounded-[36px] bg-white dark:bg-slate-900 border border-black/[0.04] dark:border-slate-800 shadow-2xl max-w-lg w-full"
      >
        {/* Dynamic Header (Fixed Top) */}
        <div className="p-5 sm:p-6 pb-3 shrink-0">
          {/* Grab Handle Bar (khusus mobile) */}
          <div className="w-12 h-1.5 bg-stone-200 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <TactileIconBadge size="md" variant="blue" className="text-xl">
                <Landmark className="h-5 w-5 stroke-[2.2]" />
              </TactileIconBadge>
              <div>
                <DialogTitle className="text-lg sm:text-xl font-bold text-[#18181B] dark:text-slate-100 tracking-tight">
                  {isSuccess ? "Rekening Ditambahkan" : "Tambah Rekening Baru"}
                </DialogTitle>
                <DialogDescription className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                  {isSuccess
                    ? "Rekening baru berhasil disimpan ke sistem"
                    : "Hubungkan bank, e-wallet, atau pos kas tunai"}
                </DialogDescription>
              </div>
            </div>

            {/* Tombol Tutup Bulat */}
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="w-9 h-9 rounded-full bg-stone-100/90 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 active:scale-95 flex items-center justify-center text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100 transition-all cursor-pointer shrink-0"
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
                <p className="text-lg font-bold text-[#18181B] dark:text-slate-100">Rekening Berhasil Disimpan!</p>
                <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Rekening <span className="font-bold text-[#18181B] dark:text-slate-100">{selectedPreset?.fullName || "baru"}</span> dengan saldo awal{" "}
                  <span className="font-bold text-[#18181B] dark:text-slate-100 tabular-nums">
                    {formatCurrency(Number(rawBalance) || 0)}
                  </span>{" "}
                  telah siap digunakan.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={handleSubmit(onSubmit)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col flex-1 min-h-0 overflow-hidden"
            >
              {/* Scrollable Form Content */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 sm:px-7 py-2 space-y-4 custom-scrollbar">
                {errorMsg && (
                  <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-red-600 dark:text-red-400 font-medium">{errorMsg}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setErrorMsg("")}
                      className="text-stone-400 hover:text-stone-600 dark:hover:text-slate-300 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* 1. Saldo Awal Box (Hero Bento Number Card) */}
                <div className="bg-[#FAF8F5] dark:bg-slate-800/50 rounded-3xl p-4 sm:p-5 border border-black/[0.04] dark:border-slate-800 shadow-2xs flex flex-col gap-2.5 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 dark:text-slate-400">
                      Saldo Awal Rekening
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
                      id="acc-bal-input"
                      inputMode="numeric"
                      placeholder="0"
                      value={rawBalance ? Number(rawBalance).toLocaleString("id-ID") : ""}
                      onChange={handleBalanceChange}
                      className={cn(
                        "w-full text-right font-black text-[#18181B] dark:text-slate-100 tracking-tight bg-transparent border-none outline-none focus:outline-none focus:ring-0 p-0 m-0 tabular-nums placeholder:text-stone-300 dark:placeholder:text-slate-600 cursor-text leading-tight",
                        rawBalance.length > 10
                          ? "!text-2xl sm:!text-3xl"
                          : rawBalance.length > 7
                            ? "!text-3xl sm:!text-4xl"
                            : "!text-4xl sm:!text-5xl"
                      )}
                    />
                  </div>

                  {/* Quick Amount Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-1 max-w-full">
                    {[
                      { label: "+100 rb", val: 100000 },
                      { label: "+500 rb", val: 500000 },
                      { label: "+1 jt", val: 1000000 },
                      { label: "+5 jt", val: 5000000 },
                      { label: "+10 jt", val: 10000000 },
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

                  {errors.initialBalance && (
                    <p className="text-[11px] text-[#E85024] font-medium mt-1">{errors.initialBalance.message}</p>
                  )}
                </div>

                {/* 2. Type/Category Switcher Tabs for Presets */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider block">
                      Pilih Jenis Bank / E-Wallet
                    </Label>
                  </div>

                  <div className="rounded-full bg-stone-100/80 dark:bg-slate-800/80 p-1 grid grid-cols-3 gap-1 mb-2 w-full border border-black/[0.03] dark:border-slate-700/50">
                    {[
                      { id: "bank" as const, label: "Bank", icon: Landmark },
                      { id: "ewallet" as const, label: "E-Wallet", icon: Wallet2 },
                      { id: "cash" as const, label: "Lainnya", icon: Banknote },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeCategoryTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveCategoryTab(tab.id)}
                          className={cn(
                            "py-2 px-1.5 sm:px-3 rounded-full text-center transition-all duration-150 cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold min-w-0",
                            isActive
                              ? "bg-[#1A1A1A] dark:bg-slate-700 text-white shadow-xs"
                              : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100 font-semibold"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Preset Grid Cards */}
                  <Controller
                    name="presetId"
                    control={control}
                    render={({ field }) => (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[170px] overflow-y-auto p-0.5 custom-scrollbar">
                        {filteredPresets.map((preset) => {
                          const isSelected = field.value === preset.id;
                          const isImgLogo = preset.logo?.startsWith("/");
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                field.onChange(preset.id);
                                const currentNick = watch("nickname");
                                if (!currentNick) {
                                  setValue("nickname", preset.name);
                                }
                              }}
                              className={cn(
                                "relative flex flex-col items-center justify-center gap-1.5 rounded-2xl p-2.5 sm:p-3 text-center select-none cursor-pointer min-h-[74px] border transition-all duration-200 min-w-0",
                                isSelected
                                  ? "bg-gradient-to-b from-orange-50/60 dark:from-orange-950/30 to-white dark:to-slate-800 ring-2 ring-[#E85024] shadow-md shadow-orange-500/10 -translate-y-0.5 border-[#E85024]/40"
                                  : "bg-white dark:bg-slate-800/70 hover:bg-stone-50/80 dark:hover:bg-slate-800 border-black/[0.04] dark:border-slate-700/60 shadow-xs hover:-translate-y-0.5"
                              )}
                            >
                              <div
                                className={cn(
                                  "w-8 h-8 rounded-xl bg-white dark:bg-slate-900 shadow-2xs flex items-center justify-center p-1 shrink-0 overflow-hidden border border-black/[0.02] dark:border-slate-800",
                                  isSelected ? "ring-1 ring-[#E85024]/30" : ""
                                )}
                              >
                                {isImgLogo ? (
                                  <img src={resolveLogoUrl(preset.logo)} alt={preset.name} width={24} height={24} loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
                                ) : (
                                  <span className="text-base leading-none">{preset.logo}</span>
                                )}
                              </div>
                              <span className="text-[11px] font-bold text-[#18181B] dark:text-slate-100 truncate w-full px-0.5">
                                {preset.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  />
                  {errors.presetId && (
                    <p className="text-[11px] text-[#E85024] font-medium mt-1">{errors.presetId.message}</p>
                  )}
                </div>

                {/* 3. Nickname & Account Number Fields */}
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <Label htmlFor="acc-nick" className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider">
                      Nama Panggilan Rekening
                    </Label>
                    <Input
                      id="acc-nick"
                      placeholder="Mis. BCA Utama, GoPay Jajan, Tabungan..."
                      className="h-12 text-sm rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/60 border-black/[0.06] dark:border-slate-700 text-[#18181B] dark:text-slate-100 font-medium px-4 focus-visible:ring-2 focus-visible:ring-black/10 dark:focus-visible:ring-white/10 focus-visible:bg-white dark:focus-visible:bg-slate-800 transition-all shadow-2xs placeholder:text-stone-400 dark:placeholder:text-slate-500"
                      {...register("nickname")}
                    />
                    {errors.nickname && (
                      <p className="text-[11px] text-[#E85024] font-medium">{errors.nickname.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="acc-num" className="text-xs font-bold text-stone-600 dark:text-slate-400 uppercase tracking-wider">
                        No. Rekening / Nomor Kartu
                      </Label>
                      <span className="text-[10px] text-stone-400 dark:text-slate-500 font-medium">Opsional</span>
                    </div>
                    <Input
                      id="acc-num"
                      placeholder="Mis. 4 digit terakhir atau no. lengkap"
                      maxLength={25}
                      className="h-12 text-sm rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/60 border-black/[0.06] dark:border-slate-700 text-[#18181B] dark:text-slate-100 font-medium px-4 focus-visible:ring-2 focus-visible:ring-black/10 dark:focus-visible:ring-white/10 focus-visible:bg-white dark:focus-visible:bg-slate-800 transition-all shadow-2xs placeholder:text-stone-400 dark:placeholder:text-slate-500"
                      {...register("accountNumber")}
                    />
                  </div>
                </div>
              </div>

              {/* 4. Fixed Pinned Footer Submit Button */}
              <div className="p-4 sm:p-6 pt-3 pb-5 sm:pb-6 shrink-0 bg-white dark:bg-slate-900 border-t border-black/[0.04] dark:border-slate-800">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full rounded-full bg-gradient-to-r from-[#FF5C28] to-[#E85024] hover:from-[#e84d1a] hover:to-[#d44319] text-white font-extrabold py-3.5 sm:py-4 text-sm sm:text-base shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> <span>Menyimpan Rekening…</span></>
                  ) : (
                    <><Plus className="h-4 w-4 stroke-[2.5]" /> <span>Tambah Rekening</span></>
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

/* ── Main widget ───────────────────────────────────────── */
export function BankAccountsWidget({ accounts }: { accounts: BankAccountRow[] }) {
  const [addOpen, setAddOpen] = useState(false);
  const { hidden, toggleHidden } = usePrivacy();
  const [showAll, setShowAll] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccountRow | null>(null);

  const displayedAccounts = showAll ? accounts : accounts.slice(0, 3);
  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
  const bankCount = accounts.filter((a) => a.type === "bank").length;
  const ewalletCount = accounts.filter((a) => a.type === "ewallet").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 }}
    >
      <Card className="shadow-sm border-[var(--card-border)]">
        <CardHeader className="p-4 sm:p-6 pb-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Landmark className="h-4 w-4 text-blue-500" />
                Rekening & Dompet
              </CardTitle>
              <p className="text-[11px] sm:text-xs text-[var(--muted-foreground)] mt-0.5">
                {bankCount} bank &bull; {ewalletCount} e-wallet &bull; {accounts.filter(a => a.type === "cash").length} tunai
              </p>
            </div>
            <button
              onClick={toggleHidden}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--muted-foreground)] bg-[var(--muted)]/50 hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
              aria-label={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
            >
              {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>

          {/* Total balance card */}
          <div className="mt-3.5 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-4 shadow-sm relative overflow-hidden text-white">
            <div className="absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-white/5" />
            <p className="text-[11px] font-medium text-emerald-100/90 tracking-wide uppercase">Total Semua Rekening</p>
            <p className="text-2xl sm:text-3xl font-black mt-1 tracking-tight tabular-nums leading-tight">
              {hidden ? "Rp ••••••••" : formatCurrency(totalBalance)}
            </p>
            <div className="mt-2.5 flex items-center gap-2 text-[10px] text-emerald-100/70 font-medium">
              <span>{bankCount} Bank</span>
              <span className="opacity-40">&bull;</span>
              <span>{ewalletCount} E-Wallet</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 pt-0">
          {/* Horizontal scroll carousel */}
          <div className="flex gap-3 overflow-x-auto overflow-y-visible py-4 -my-4 px-1 -mx-1 scrollbar-none snap-x snap-mandatory min-h-[160px]">
            {displayedAccounts.map((account, i) => (
              <motion.div
                key={account.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
                className="snap-start shrink-0"
              >
                <AccountCard account={account} hidden={hidden} />
              </motion.div>
            ))}

            {accounts.length > 3 && (
              <button
                onClick={() => setShowAll(!showAll)}
                className="snap-start shrink-0 w-28 h-[135px] sm:h-[150px] rounded-2xl border border-dashed border-[var(--card-border)] bg-[var(--muted)]/10 flex flex-col items-center justify-center gap-1 text-[var(--muted-foreground)] hover:border-emerald-500/40 hover:text-emerald-500 hover:bg-emerald-500/5 transition-all duration-200 cursor-pointer"
              >
                <span className="text-xs font-semibold px-2">{showAll ? "Tutup" : "Lihat Semua"}</span>
              </button>
            )}

            <button
              onClick={() => setAddOpen(true)}
              className="snap-start shrink-0 w-28 h-[135px] sm:h-[150px] rounded-2xl border border-dashed border-[var(--card-border)] bg-[var(--muted)]/10 flex flex-col items-center justify-center gap-2 text-[var(--muted-foreground)] hover:border-emerald-500/40 hover:text-emerald-500 hover:bg-emerald-500/5 transition-all duration-200 cursor-pointer"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--muted)] shadow-sm">
                <Plus className="h-4 w-4" />
              </div>
              <span className="text-[11px] font-semibold text-center px-2 leading-tight">Tambah Baru</span>
            </button>
          </div>

          {/* Account list view */}
          <div className="mt-4 space-y-1 max-h-[220px] overflow-y-auto pr-0.5 custom-scrollbar">
            {accounts.map((account) => {
              const pct = totalBalance > 0 ? Math.round((account.balance / totalBalance) * 100) : 0;
              const isImgLogo = account.logo?.startsWith("/");

              return (
                <div
                  key={account.id}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[var(--muted)]/60 border border-transparent hover:border-[var(--card-border)]/30 transition-all cursor-default group"
                >
                  {/* UBAHAN 3: Render Gambar Logo Bank di Tampilan Baris List/Daftar Bawah */}
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base border border-[var(--card-border)]/30 overflow-hidden",
                      isImgLogo ? "bg-slate-50 dark:bg-neutral-900 p-1" : ""
                    )}
                    style={
                      !isImgLogo
                        ? { background: `linear-gradient(135deg, ${account.gradient[0]}15, ${account.gradient[1]}08)` }
                        : undefined
                    }
                  >
                    {isImgLogo ? (
                      <img src={resolveLogoUrl(account.logo)} alt={account.name} width={32} height={32} loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
                    ) : (
                      account.logo
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-[var(--foreground)] truncate">{account.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-[var(--muted-foreground)]">
                      <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5 gap-0.5 font-medium border-none shadow-none bg-[var(--muted)] text-[var(--muted-foreground)]">
                        <TypeIcon type={account.type as BankAccountType} size={8} />
                        <span className="capitalize">{account.type}</span>
                      </Badge>
                      {account.account_number && (
                        <span className="truncate max-w-[70px] sm:max-w-none">
                          &bull; {account.account_number}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end shrink-0 text-right">
                    <p className="text-xs sm:text-sm font-bold text-[var(--foreground)] tabular-nums">
                      {hidden ? "••••" : formatCurrency(account.balance, true)}
                    </p>
                    <p className="text-[9px] font-medium text-[var(--muted-foreground)] mt-0.5">{pct}% porsi</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingAccount(account)}
                    className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                    aria-label={`Ubah saldo ${account.name}`}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                  </button>

                  <ChevronRight className="h-3.5 w-3.5 text-[var(--muted-foreground)] opacity-0 md:group-hover:opacity-100 transition-opacity hidden sm:block" />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <AddAccountDialog open={addOpen} onOpenChange={setAddOpen} />
      <EditAccountDialog
        account={editingAccount}
        open={!!editingAccount}
        onOpenChange={(open) => {
          if (!open) setEditingAccount(null);
        }}
      />
    </motion.div>
  );
}
