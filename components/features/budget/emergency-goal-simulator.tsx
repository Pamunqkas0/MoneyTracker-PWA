"use client";

import React, { useState, useMemo } from "react";
import { ShieldCheck, Calculator, Sparkles, CalendarClock, TrendingUp } from "lucide-react";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { cn, formatDate } from "@/lib/utils";
import type { BankAccountRow, BudgetItemRow, SavingsGoalRow } from "@/lib/supabase/types";

interface EmergencyGoalSimulatorProps {
  bankAccounts: BankAccountRow[];
  budgets: BudgetItemRow[];
  savingsGoals: SavingsGoalRow[];
}

const MULTIPLIERS = [
  { id: 6, label: "Single (6x)" },
  { id: 9, label: "Menikah (9x)" },
  { id: 12, label: "Keluarga (12x)" },
] as const;

export function EmergencyGoalSimulator({
  bankAccounts,
  budgets,
  savingsGoals,
}: EmergencyGoalSimulatorProps) {
  const { formatMoney } = usePrivacy();
  const [activeTab, setActiveTab] = useState<"emergency" | "goal">("emergency");

  const totalLiquidBalance = useMemo(
    () => bankAccounts.reduce((sum, acc) => sum + Number(acc.balance || 0), 0),
    [bankAccounts]
  );

  const baselineExpense = useMemo(() => {
    const spent = budgets.reduce((sum, b) => sum + Number(b.spent || 0), 0);
    const limit = budgets.reduce((sum, b) => sum + Number(b.limit || 0), 0);
    const candidate = spent > 500_000 ? spent : limit > 500_000 ? limit : 3_500_000;
    return Math.min(25_000_000, Math.max(1_000_000, Math.round(candidate / 250_000) * 250_000));
  }, [budgets]);

  // Tab 1: Emergency Fund State
  const [multiplier, setMultiplier] = useState<6 | 9 | 12>(6);
  const [monthlyExpense, setMonthlyExpense] = useState<number>(baselineExpense);

  const emergencyMetrics = useMemo(() => {
    const idealFund = monthlyExpense * multiplier;
    const monthsCovered = monthlyExpense > 0 ? totalLiquidBalance / monthlyExpense : 0;
    const progressPct = idealFund > 0 ? Math.min(100, Math.round((totalLiquidBalance / idealFund) * 100)) : 0;
    const shortfall = Math.max(0, idealFund - totalLiquidBalance);
    return {
      idealFund,
      monthsCovered,
      progressPct,
      shortfall,
      isSafe: totalLiquidBalance >= idealFund,
    };
  }, [monthlyExpense, multiplier, totalLiquidBalance]);

  // Tab 2: Goal What-If State
  const activeGoals = useMemo(
    () => savingsGoals.filter((g) => g.current_amount < g.target_amount),
    [savingsGoals]
  );
  const [selectedGoalId, setSelectedGoalId] = useState<string>(activeGoals[0]?.id || "");
  const [monthlyContribution, setMonthlyContribution] = useState<number>(1_000_000);

  const selectedGoal = useMemo(
    () => activeGoals.find((g) => g.id === selectedGoalId) || activeGoals[0] || null,
    [activeGoals, selectedGoalId]
  );

  const goalProjection = useMemo(() => {
    if (!selectedGoal) return null;
    const remaining = Math.max(0, selectedGoal.target_amount - selectedGoal.current_amount);
    const monthsNeeded = monthlyContribution > 0 ? Math.ceil(remaining / monthlyContribution) : 0;
    const etaDate = new Date();
    etaDate.setMonth(etaDate.getMonth() + monthsNeeded);

    const targetDateObj = selectedGoal.target_date ? new Date(selectedGoal.target_date) : null;
    const isAhead =
      targetDateObj && !Number.isNaN(targetDateObj.getTime()) ? etaDate <= targetDateObj : null;

    return {
      remaining,
      monthsNeeded,
      etaLabel: etaDate.toLocaleDateString("id-ID", { month: "short", year: "numeric" }),
      isAhead,
    };
  }, [selectedGoal, monthlyContribution]);

  return (
    <section className="rounded-[28px] sm:rounded-[32px] bg-[var(--surface-card)] border border-[var(--card-border)] p-5 sm:p-6 shadow-xs flex flex-col gap-4">
      {/* Header + Segmented Pill Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <TactileIconBadge
            variant={activeTab === "emergency" ? "lime" : "yellow"}
            size="md"
            shape="squircle"
          >
            {activeTab === "emergency" ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <Calculator className="w-5 h-5" />
            )}
          </TactileIconBadge>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black tracking-tight text-[var(--foreground)]">
              Simulator Keuangan
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Cek dana darurat & proyeksi target
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("emergency")}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
              activeTab === "emergency"
                ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
            )}
          >
            Dana Darurat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("goal")}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
              activeTab === "goal"
                ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
            )}
          >
            Simulasi Target
          </button>
        </div>
      </div>

      {activeTab === "emergency" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Summary Banner */}
          <div className="lg:col-span-6 rounded-[24px] bg-[var(--surface-inset)] border border-[var(--card-border)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                  Ketahanan Saldo Cair
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[var(--foreground)] tabular-nums mt-0.5">
                  {emergencyMetrics.monthsCovered.toFixed(1)} Bulan
                </p>
              </div>
              <span
                className={cn(
                  "px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0",
                  emergencyMetrics.isSafe
                    ? "bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2]"
                    : "bg-[#FFE8E0] dark:bg-[#3D1C14] text-[#C23B16] dark:text-[#FFA88C]"
                )}
              >
                {emergencyMetrics.isSafe ? "Aman Tercukupi" : `${emergencyMetrics.progressPct}% Tercapai`}
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  emergencyMetrics.isSafe ? "bg-[#8CE644]" : "bg-[#E85024]"
                )}
                style={{ width: `${Math.max(4, emergencyMetrics.progressPct)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div className="rounded-2xl bg-[var(--surface-card)] border border-[var(--card-border)] p-2.5">
                <span className="block text-[10px] font-bold text-[var(--text-secondary)]">
                  Target Ideal ({multiplier}x)
                </span>
                <span className="mt-0.5 block font-black text-[var(--foreground)] tabular-nums whitespace-nowrap">
                  {formatMoney(emergencyMetrics.idealFund)}
                </span>
              </div>
              <div className="rounded-2xl bg-[var(--surface-card)] border border-[var(--card-border)] p-2.5">
                <span className="block text-[10px] font-bold text-[var(--text-secondary)]">
                  {emergencyMetrics.isSafe ? "Surplus Keamanan" : "Masih Kurang"}
                </span>
                <span
                  className={cn(
                    "mt-0.5 block font-black tabular-nums whitespace-nowrap",
                    emergencyMetrics.isSafe
                      ? "text-[#166534] dark:text-[#D8F5A2]"
                      : "text-[#E85024]"
                  )}
                >
                  {emergencyMetrics.isSafe
                    ? formatMoney(totalLiquidBalance - emergencyMetrics.idealFund)
                    : formatMoney(emergencyMetrics.shortfall)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Interactive Controls */}
          <div className="lg:col-span-6 rounded-[24px] bg-[var(--surface-inset)] border border-[var(--card-border)] p-4 space-y-4">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[var(--foreground)]">
                Profil Tanggungan
              </span>
              <div className="flex flex-wrap gap-1.5">
                {MULTIPLIERS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMultiplier(m.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border",
                      multiplier === m.id
                        ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] border-[var(--brand-dark)]"
                        : "bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--card-border)] hover:text-[var(--foreground)]"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="sim-monthly-expense" className="font-bold text-[var(--foreground)]">
                  Pengeluaran Bulanan
                </label>
                <span className="font-black text-[#E85024] tabular-nums whitespace-nowrap">
                  {formatMoney(monthlyExpense)}
                </span>
              </div>
              <input
                id="sim-monthly-expense"
                type="range"
                min={1_000_000}
                max={25_000_000}
                step={250_000}
                value={monthlyExpense}
                onChange={(e) => setMonthlyExpense(Number(e.target.value))}
                className="w-full accent-[#E85024] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-semibold text-[var(--text-secondary)]">
                <span>Rp 1 Jt</span>
                <span>Rp 12,5 Jt</span>
                <span>Rp 25 Jt</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-[24px] bg-[var(--surface-inset)] border border-[var(--card-border)] p-4 space-y-4">
          {!selectedGoal || !goalProjection ? (
            <div className="py-4 text-center text-xs text-[var(--text-secondary)]">
              Belum ada target tabungan aktif untuk disimulasikan. Buat target baru di atas terlebih dahulu.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-6 space-y-3">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[var(--foreground)]">Pilih Target</span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeGoals.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedGoalId(g.id)}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border",
                          selectedGoal.id === g.id
                            ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] border-[var(--brand-dark)]"
                            : "bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--card-border)] hover:text-[var(--foreground)]"
                        )}
                      >
                        {g.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label htmlFor="sim-monthly-contrib" className="font-bold text-[var(--foreground)]">
                      Setoran Rutin / Bulan
                    </label>
                    <span className="font-black text-[#E85024] tabular-nums whitespace-nowrap">
                      {formatMoney(monthlyContribution)}
                    </span>
                  </div>
                  <input
                    id="sim-monthly-contrib"
                    type="range"
                    min={200_000}
                    max={15_000_000}
                    step={100_000}
                    value={monthlyContribution}
                    onChange={(e) => setMonthlyContribution(Number(e.target.value))}
                    className="w-full accent-[#E85024] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-semibold text-[var(--text-secondary)]">
                    <span>Rp 200 Rb</span>
                    <span>Rp 7,5 Jt</span>
                    <span>Rp 15 Jt</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-2xl bg-[var(--surface-card)] border border-[var(--card-border)] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                    <CalendarClock className="w-4 h-4 text-[#E85024]" />
                    Estimasi Tercapai
                  </span>
                  {goalProjection.isAhead !== null && (
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-[10px] font-extrabold",
                        goalProjection.isAhead
                          ? "bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2]"
                          : "bg-[#FFE8E0] dark:bg-[#3D1C14] text-[#C23B16] dark:text-[#FFA88C]"
                      )}
                    >
                      {goalProjection.isAhead ? "Lebih Cepat dari Tenggat" : "Lewat dari Tenggat"}
                    </span>
                  )}
                </div>

                <p className="text-2xl font-black text-[var(--foreground)] tabular-nums">
                  {goalProjection.monthsNeeded} Bulan Lagi ({goalProjection.etaLabel})
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[var(--text-secondary)] pt-1 border-t border-[var(--card-border)]">
                  <span className="inline-flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                    Sisa target: <strong className="text-[var(--foreground)] tabular-nums">{formatMoney(goalProjection.remaining)}</strong>
                  </span>
                  {selectedGoal.target_date && (
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Tenggat: {formatDate(selectedGoal.target_date, "dd MMM yyyy")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
