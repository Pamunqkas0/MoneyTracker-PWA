"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  PiggyBank,
  ShieldAlert,
  ShoppingBag,
  X,
} from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { applyDeficitBudgetAdjustment } from "@/app/actions/deficit-recovery";
import { TactileIconBadge, type TactileIconVariant } from "@/components/ui/tactile-icon-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePrivacy } from "@/components/providers/privacy-provider";
import type { DeficitRecoveryPlan } from "@/lib/deficit-recovery-types";

interface DeficitRecoveryCardProps {
  plan: DeficitRecoveryPlan | null;
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function DeficitRecoveryCard({ plan }: DeficitRecoveryCardProps) {
  const router = useRouter();
  const [dismissalLoaded, setDismissalLoaded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const { formatMoney } = usePrivacy();
  const [activeRecommendation, setActiveRecommendation] = useState(0);
  const [error, setError] = useState("");
  const prefersReducedMotion = useReducedMotion();

  const dismissalKey = plan
    ? `deficit-recovery-dismissed-${plan.previousYear}-${plan.previousMonth}`
    : "deficit-recovery-dismissed-none";

  useEffect(() => {
    setDismissed(window.localStorage.getItem(dismissalKey) === "true");
    setDismissalLoaded(true);
  }, [dismissalKey]);

  if (!plan || !dismissalLoaded || dismissed) return null;

  const periodLabel = `${MONTH_NAMES[plan.previousMonth]} ${plan.previousYear}`;
  const flexible = plan.flexibleBudget;
  const recommendations: Array<{
    badgeVariant: TactileIconVariant;
    icon: React.ReactNode;
    title: string;
    description: string;
  }> = [
    {
      badgeVariant: "coral",
      icon: <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />,
      title: flexible ? `Pangkas ${flexible.label}` : "Pangkas pos fleksibel",
      description: flexible
        ? `Hemat ${formatMoney(flexible.reductionAmount)} dari budget bulan ini.`
        : "Belum ada kategori fleksibel yang bisa dikurangi.",
    },
    {
      badgeVariant: "yellow",
      icon: <CalendarDays className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />,
      title: "Batas harian",
      description: `Sisihkan ${formatMoney(plan.dailyRecoveryTarget)} per hari agar arus kas kembali positif.`,
    },
    {
      badgeVariant: "lime",
      icon: <PiggyBank className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />,
      title: "Tinjau tabungan",
      description: plan.savingsGoal
        ? `Tunda ${formatMoney(plan.savingsGoal.suggestedAmount)} ke ${plan.savingsGoal.name}.`
        : "Tinjau setoran sukarela bulan ini.",
    },
  ];

  const currentStrategy = recommendations[activeRecommendation] ?? recommendations[0];
  const clampedPercent = Math.max(0, Math.min(100, plan.recoveryPercent));

  const moveRecommendation = (direction: -1 | 1) => {
    setActiveRecommendation((current) =>
      (current + direction + recommendations.length) % recommendations.length,
    );
  };

  const dismiss = () => {
    window.localStorage.setItem(dismissalKey, "true");
    setDismissed(true);
  };

  const applyAdjustment = async () => {
    setIsApplying(true);
    setError("");
    try {
      const result = await applyDeficitBudgetAdjustment(plan.currentMonth, plan.currentYear);
      if (!result.success) {
        setError(result.error || "Penyesuaian budget gagal diterapkan.");
        return;
      }

      setConfirmOpen(false);
      router.refresh();
    } catch {
      setError("Penyesuaian budget gagal diterapkan. Coba lagi.");
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <>
      <section
        aria-labelledby="deficit-recovery-title"
        className="relative w-full rounded-[28px] sm:rounded-[32px] border border-[var(--card-border)] bg-[var(--surface-card)] p-5 sm:p-6 shadow-xs flex flex-col gap-4 transition-colors"
      >
        {/* 1. Compact Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TactileIconBadge size="md" variant="coral" shape="squircle">
              <ShieldAlert className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
            </TactileIconBadge>
            <div className="min-w-0">
              <h2
                id="deficit-recovery-title"
                className="text-base sm:text-lg font-black tracking-tight text-[var(--foreground)] leading-tight"
              >
                Rencana pemulihan
              </h2>
              <p className="mt-0.5 text-[11px] sm:text-xs font-bold text-[#C23B16] dark:text-[#FFA88C] tabular-nums leading-snug">
                {periodLabel} • Defisit {formatMoney(plan.deficitAmount)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={dismiss}
            aria-label="Sembunyikan rekomendasi defisit bulan ini"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] active:scale-95 cursor-pointer"
          >
            <X className="h-4 w-4 stroke-[2.2]" />
          </button>
        </div>

        {/* 2. Nested Warm Inset Strategy Panel */}
        <div className="rounded-[22px] bg-[var(--surface-inset)] border border-[var(--card-border)] p-4 flex flex-col gap-3">
          {/* Stepper Pills + Prev/Next Controls */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0" role="tablist" aria-label="Pilih strategi pemulihan">
              {recommendations.map((rec, index) => {
                const isActive = index === activeRecommendation;
                return (
                  <button
                    key={rec.title}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Langkah ${index + 1}: ${rec.title}`}
                    onClick={() => setActiveRecommendation(index)}
                    className={
                      isActive
                        ? "h-7 px-3 rounded-full bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer"
                        : "h-7 w-7 rounded-full bg-[var(--surface-card)] text-[var(--muted-foreground)] text-[11px] font-bold hover:text-[var(--foreground)] border border-[var(--card-border)] flex items-center justify-center transition-all cursor-pointer"
                    }
                  >
                    {isActive ? `Langkah ${index + 1}` : index + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => moveRecommendation(-1)}
                aria-label="Lihat strategi sebelumnya"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-card)] border border-[var(--card-border)] text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => moveRecommendation(1)}
                aria-label="Lihat strategi berikutnya"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-card)] border border-[var(--card-border)] text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] cursor-pointer"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Active Strategy Content */}
          <div className="min-h-[64px]" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <m.article
                key={activeRecommendation}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="flex items-start gap-3"
              >
                <TactileIconBadge size="md" variant={currentStrategy.badgeVariant} shape="squircle">
                  {currentStrategy.icon}
                </TactileIconBadge>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-[var(--foreground)] leading-snug">
                    {currentStrategy.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                    {currentStrategy.description}
                  </p>
                </div>
              </m.article>
            </AnimatePresence>
          </div>
        </div>

        {/* 3. Recovery Progress (SavOr Signature Progress Bar with 2px Ink Divider) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold text-[var(--muted-foreground)]">
                Pemulihan bulan ini
              </span>
              <p className="mt-0.5 text-xs sm:text-sm font-black text-[var(--foreground)] tabular-nums truncate">
                {formatMoney(plan.recoveredAmount)}{" "}
                <span className="font-semibold text-[var(--muted-foreground)]">
                  / {formatMoney(plan.deficitAmount)}
                </span>
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#D8F5A2] dark:bg-[#1B3610] px-2.5 py-0.5 text-xs font-black tabular-nums text-[#166534] dark:text-[#D8F5A2]">
              {plan.recoveryPercent}%
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 w-full h-3"
            role="progressbar"
            aria-label="Progres pemulihan defisit"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clampedPercent}
          >
            {clampedPercent > 0 && (
              <div
                className="h-full rounded-full bg-[#E85024] transition-[width] duration-500"
                style={{ width: `${clampedPercent}%` }}
              />
            )}
            <div className="w-[2px] h-full rounded-full bg-[#1A1A1A] dark:bg-[#F5F3EE] shrink-0" />
            <div className="h-full flex-1 rounded-full bg-[var(--surface-muted)]" />
          </div>
        </div>

        {/* 4. Primary Action */}
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={!flexible}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#E85024] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-xs transition-all hover:bg-[#D44319] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E85024] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          Terapkan penyesuaian budget
        </button>
      </section>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent
          hideClose
          showHandle
          className="p-0 overflow-hidden flex flex-col max-h-[90svh] sm:max-h-[86vh] h-auto rounded-t-[32px] sm:rounded-[36px] bg-[var(--surface-card)] border border-[var(--card-border)] shadow-2xl max-w-lg w-full"
        >
          <DialogHeader className="p-5 pb-3 sm:p-6 sm:pb-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <TactileIconBadge size="md" variant="coral" className="h-11 w-11">
                  <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                </TactileIconBadge>
                <div className="min-w-0">
                  <DialogTitle className="text-base font-black tracking-tight text-[var(--foreground)] sm:text-lg">
                    Terapkan penyesuaian?
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                    Limit budget {flexible?.label ?? "kategori"} akan dikurangi.
                  </DialogDescription>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isApplying}
                aria-label="Tutup dialog"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4 w-4 stroke-[2.5]" />
              </button>
            </div>
          </DialogHeader>

          <div className="px-5 py-3 sm:px-6">
            <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--surface-inset)] p-4">
              <p className="text-xs font-bold text-[var(--muted-foreground)]">{flexible?.label ?? "Kategori"}</p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[var(--muted-foreground)]">Limit saat ini</p>
                  <p className="truncate text-sm font-bold tabular-nums text-[var(--foreground)]">
                    {flexible ? formatMoney(flexible.currentLimit) : "-"}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" aria-hidden="true" />
                <div className="min-w-0 text-right">
                  <p className="text-[11px] font-medium text-[var(--muted-foreground)]">Limit baru</p>
                  <p className="truncate text-sm font-black tabular-nums text-[#E85024]">
                    {flexible ? formatMoney(flexible.proposedLimit) : "-"}
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Hanya limit budget yang berubah; transaksi dan saldo tetap.
            </p>
            {error && <p role="alert" className="mt-3 text-sm font-semibold text-rose-600">{error}</p>}
          </div>

          <DialogFooter className="px-5 pb-5 pt-3 sm:px-6 sm:pb-6">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={isApplying}
              className="min-h-11 rounded-full border border-[var(--card-border)] bg-[var(--surface-card)] px-5 text-sm font-bold text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] disabled:opacity-60 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={applyAdjustment}
              disabled={isApplying || !flexible}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#E85024] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#D44319] disabled:opacity-60 cursor-pointer"
            >
              {isApplying ? "Menerapkan..." : <><Check className="h-4 w-4" /> Terapkan limit</>}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
