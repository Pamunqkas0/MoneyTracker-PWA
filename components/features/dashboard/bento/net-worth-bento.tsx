"use client";

import React, { useMemo, useState } from "react";
import {
  Wallet,
  PiggyBank,
  TrendingUp,
  Users,
  Eye,
  EyeOff,
} from "lucide-react";
import { formatCurrency, cn } from "@/lib/utils";
import { usePrivacy } from "@/components/providers/privacy-provider";
import type { MonthlyData } from "@/lib/types";
import type {
  BankAccountRow,
  SavingsGoalRow,
  StockHoldingRow,
  DebtReceivableRow,
} from "@/lib/supabase/types";
import { TactileIconBadge, type TactileIconVariant } from "@/components/ui/tactile-icon-badge";

interface NetWorthBentoProps {
  bankAccounts: BankAccountRow[];
  savingsGoals: SavingsGoalRow[];
  stockHoldings: StockHoldingRow[];
  debtsReceivables: DebtReceivableRow[];
  monthlyData: MonthlyData[];
}

export function NetWorthBento({
  bankAccounts = [],
  savingsGoals = [],
  stockHoldings = [],
  debtsReceivables = [],
  monthlyData = [],
}: NetWorthBentoProps) {
  const { isPrivacyMode } = usePrivacy();
  const [viewMode, setViewMode] = useState<"allocation" | "trend">("allocation");
  const [hideBalance, setHideBalance] = useState(false);
  const isHidden = isPrivacyMode || hideBalance;
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);

  // 1. Compute real asset & liability totals
  const metrics = useMemo(() => {
    const cashTotal = bankAccounts.reduce((sum, acc) => sum + Number(acc.balance || 0), 0);
    const savingsTotal = savingsGoals.reduce((sum, g) => sum + Number(g.current_amount || 0), 0);
    const stocksTotal = stockHoldings.reduce(
      (sum, s) => sum + Number(s.shares_count || 0) * Number(s.current_price || s.avg_buy_price || 0),
      0
    );

    let receivablesTotal = 0;
    let debtsTotal = 0;

    debtsReceivables.forEach((item) => {
      if (item.status !== "open") return;
      const remaining = Math.max(0, Number(item.amount || 0) - Number(item.paid_amount || 0));
      if (item.type === "receivable") receivablesTotal += remaining;
      else debtsTotal += remaining;
    });

    const grossAssets = cashTotal + savingsTotal + stocksTotal + receivablesTotal;
    const netWorth = grossAssets - debtsTotal;

    const buckets: Array<{
      id: string;
      label: string;
      amount: number;
      pct: number;
      barColor: string;
      badgeVariant: TactileIconVariant;
      icon: React.ReactNode;
    }> = [
      {
        id: "cash",
        label: "Kas & Bank",
        amount: cashTotal,
        pct: grossAssets > 0 ? Math.round((cashTotal / grossAssets) * 100) : 0,
        barColor: "#7BD93A",
        badgeVariant: "lime",
        icon: <Wallet className="w-3.5 h-3.5 stroke-[2.3]" />,
      },
      {
        id: "savings",
        label: "Tabungan",
        amount: savingsTotal,
        pct: grossAssets > 0 ? Math.round((savingsTotal / grossAssets) * 100) : 0,
        barColor: "#38BDF8",
        badgeVariant: "cyan",
        icon: <PiggyBank className="w-3.5 h-3.5 stroke-[2.3]" />,
      },
      {
        id: "stocks",
        label: "Saham IDX",
        amount: stocksTotal,
        pct: grossAssets > 0 ? Math.round((stocksTotal / grossAssets) * 100) : 0,
        barColor: "#F6CA65",
        badgeVariant: "yellow",
        icon: <TrendingUp className="w-3.5 h-3.5 stroke-[2.3]" />,
      },
      {
        id: "receivables",
        label: "Piutang",
        amount: receivablesTotal,
        pct: grossAssets > 0 ? Math.round((receivablesTotal / grossAssets) * 100) : 0,
        barColor: "#818CF8",
        badgeVariant: "blue",
        icon: <Users className="w-3.5 h-3.5 stroke-[2.3]" />,
      },
    ];

    return {
      cashTotal,
      savingsTotal,
      stocksTotal,
      receivablesTotal,
      debtsTotal,
      grossAssets,
      netWorth,
      buckets,
    };
  }, [bankAccounts, savingsGoals, stockHoldings, debtsReceivables]);

  // 2. Reconstruct real 6-month historical Net Worth trajectory backwards from current Net Worth
  const trendData = useMemo(() => {
    const slice = monthlyData.slice(-6);
    if (slice.length === 0) {
      return { points: [], path: "", area: "", deltaPct: 0 };
    }

    // Work backwards: netWorth[i-1] = netWorth[i] - (income[i] - expense[i])
    const values: number[] = new Array(slice.length).fill(metrics.netWorth);
    for (let i = slice.length - 1; i > 0; i--) {
      const monthNetFlow = Number(slice[i].income || 0) - Number(slice[i].expense || 0);
      values[i - 1] = values[i] - monthNetFlow;
    }

    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const range = Math.max(maxVal - minVal, 1000);

    const width = 500;
    const height = 120;
    const padX = 28;
    const chartW = width - padX * 2;

    const points = slice.map((m, idx) => {
      const x =
        slice.length === 1 ? width / 2 : padX + (idx / (slice.length - 1)) * chartW;
      const norm = (values[idx] - minVal) / range;
      const y = height - 18 - norm * (height - 40);
      return {
        idx,
        label: m.month.slice(0, 3),
        val: values[idx],
        x,
        y,
      };
    });

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      path += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    const area = `${path} L ${points[points.length - 1].x} 112 L ${points[0].x} 112 Z`;

    const firstVal = values[0];
    const lastVal = values[values.length - 1];
    const deltaPct =
      firstVal !== 0 ? ((lastVal - firstVal) / Math.abs(firstVal)) * 100 : 0;

    return { points, path, area, deltaPct };
  }, [monthlyData, metrics.netWorth]);

  const activePoint =
    trendData.points.length > 0
      ? trendData.points[
          selectedMonthIdx !== null && selectedMonthIdx < trendData.points.length
            ? selectedMonthIdx
            : trendData.points.length - 1
        ]
      : null;

  const isPositiveTrend = trendData.deltaPct >= 0;

  return (
    <section className="w-full rounded-[28px] sm:rounded-[32px] bg-[var(--surface-card)] border border-[var(--card-border)] shadow-xs p-5 sm:p-6 flex flex-col gap-4 transition-colors">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2 className="text-base font-black text-[var(--foreground)] tracking-tight leading-tight">
              Kekayaan Bersih
            </h2>
            <button
              type="button"
              onClick={() => setHideBalance((prev) => !prev)}
              aria-label={hideBalance ? "Tampilkan nominal" : "Sembunyikan nominal"}
              className="p-1 rounded-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
            >
              {hideBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
          <p className="text-[11px] font-medium text-[var(--muted-foreground)] mt-0.5">
            Portofolio aset terpadu
          </p>
        </div>

        {/* Mode Switcher: Alokasi | Tren */}
        <div className="bg-[var(--surface-inset)] p-0.5 sm:p-1 rounded-full border border-[var(--card-border)] flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("allocation")}
            className={cn(
              "px-2.5 sm:px-3 py-1 rounded-full text-[10.5px] sm:text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap",
              viewMode === "allocation"
                ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            Alokasi
          </button>
          <button
            type="button"
            onClick={() => setViewMode("trend")}
            className={cn(
              "px-2.5 sm:px-3 py-1 rounded-full text-[10.5px] sm:text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap",
              viewMode === "trend"
                ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            )}
          >
            Tren
          </button>
        </div>
      </div>

      {/* Hero Net Worth Value */}
      <div>
        <p className="text-[clamp(1.65rem,6.6vw,2.15rem)] font-black text-[var(--foreground)] tracking-tight tabular-nums whitespace-nowrap leading-tight">
          {isHidden ? "*****" : formatCurrency(metrics.netWorth)}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-[#F4FCE6] dark:bg-[#1B3610]/60 border border-[#D8F5A2]/80 dark:border-emerald-800/40 px-2.5 py-0.5 text-[10.5px] font-bold text-[#166534] dark:text-[#D8F5A2] tabular-nums">
            Aset {isHidden ? "*****" : formatCurrency(metrics.grossAssets, true)}
          </span>
          {metrics.debtsTotal > 0 ? (
            <span className="rounded-full bg-[#FFE8E0] dark:bg-[#3D1C14] border border-[#F5D5BE]/80 dark:border-orange-900/40 px-2.5 py-0.5 text-[10.5px] font-bold text-[#C23B16] dark:text-[#FFA88C] tabular-nums">
              Utang {isHidden ? "*****" : `−${formatCurrency(metrics.debtsTotal, true)}`}
            </span>
          ) : (
            <span className="rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--muted-foreground)]">
              Bebas Utang
            </span>
          )}
        </div>
      </div>

      {viewMode === "allocation" ? (
        <div className="flex flex-col gap-3">
          {/* Segmented Multi-Asset Allocation Bar */}
          <div className="flex items-center gap-1 w-full h-3 rounded-full overflow-hidden bg-[var(--surface-muted)] p-0.5">
            {metrics.grossAssets > 0 ? (
              metrics.buckets
                .filter((b) => b.amount > 0)
                .map((b) => (
                  <div
                    key={b.id}
                    title={`${b.label}: ${b.pct}%`}
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(4, (b.amount / metrics.grossAssets) * 100)}%`,
                      backgroundColor: b.barColor,
                    }}
                  />
                ))
            ) : (
              <div className="h-full w-full rounded-full bg-[var(--surface-muted)]" />
            )}
          </div>

          {/* 2x2 Asset Class Breakdown Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {metrics.buckets.map((bucket) => (
              <div
                key={bucket.id}
                className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-3 flex flex-col gap-2 min-w-0"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <TactileIconBadge size="sm" shape="squircle" variant={bucket.badgeVariant}>
                    {bucket.icon}
                  </TactileIconBadge>
                  <span className="text-[10px] font-black tabular-nums text-[var(--muted-foreground)]">
                    {bucket.pct}%
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-semibold text-[var(--muted-foreground)] truncate">
                    {bucket.label}
                  </span>
                  <p className="mt-0.5 text-xs sm:text-sm font-black text-[var(--foreground)] tabular-nums whitespace-nowrap tracking-tight truncate">
                    {isHidden ? "*****" : formatCurrency(bucket.amount)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* 6-Month Net Worth Trajectory Chart */
        <div className="rounded-[22px] bg-[var(--surface-inset)] border border-[var(--card-border)] pt-9 pb-3 px-3 relative">
          {activePoint ? (
            <>
              {/* Floating SavOr Pill Tooltip */}
              <div
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] text-[10.5px] font-bold px-3 py-1 rounded-full shadow-sm flex items-center gap-1.5 pointer-events-none select-none whitespace-nowrap tabular-nums transition-all duration-200"
                style={{
                  left: `${Math.max(24, Math.min(76, (activePoint.x / 500) * 100))}%`,
                  top: "20px",
                }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: isPositiveTrend ? "#8CE644" : "#E85024" }}
                />
                <span>
                  {activePoint.label} · {isHidden ? "*****" : formatCurrency(activePoint.val, true)}
                </span>
              </div>

              <div className="relative w-full h-28 sm:h-32">
                <svg
                  viewBox="0 0 500 120"
                  preserveAspectRatio="none"
                  className="w-full h-full block"
                >
                  <defs>
                    <linearGradient id="netWorthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={isPositiveTrend ? "#8CE644" : "#FF7A45"}
                        stopOpacity="0.4"
                      />
                      <stop
                        offset="100%"
                        stopColor={isPositiveTrend ? "#D8F5A2" : "#F5D5BE"}
                        stopOpacity="0.0"
                      />
                    </linearGradient>
                  </defs>

                  {trendData.points.map((pt) => (
                    <line
                      key={pt.idx}
                      x1={pt.x}
                      x2={pt.x}
                      y1={8}
                      y2={112}
                      stroke="currentColor"
                      className="text-black/[0.05] dark:text-white/[0.06]"
                      strokeWidth="1"
                      strokeDasharray="3 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}

                  <path d={trendData.area} fill="url(#netWorthGrad)" />
                  <line
                    x1="28"
                    x2="472"
                    y1="112"
                    y2="112"
                    stroke="currentColor"
                    className="text-black/15 dark:text-white/15"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                  <line
                    x1={activePoint.x}
                    y1={activePoint.y}
                    x2={activePoint.x}
                    y2={112}
                    stroke="currentColor"
                    className="text-[#18181B]/55 dark:text-[#F5F3EE]/55"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={trendData.path}
                    fill="none"
                    stroke={isPositiveTrend ? "#5BB82A" : "#E85024"}
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                {/* Crisp HTML Golden Coin Marker */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#FAD170] border-2 border-[#18181B] ring-4 ring-[#FAD170]/35 shadow-xs transition-all duration-200"
                  style={{
                    left: `${(activePoint.x / 500) * 100}%`,
                    top: `${(activePoint.y / 120) * 100}%`,
                  }}
                />

                {/* Tap columns */}
                <div
                  className="absolute inset-0 z-10 grid"
                  style={{ gridTemplateColumns: `repeat(${trendData.points.length}, minmax(0, 1fr))` }}
                >
                  {trendData.points.map((pt) => (
                    <button
                      key={pt.idx}
                      type="button"
                      aria-label={`Lihat bulan ${pt.label}`}
                      onClick={() => setSelectedMonthIdx(pt.idx)}
                      onMouseEnter={() => setSelectedMonthIdx(pt.idx)}
                      className="h-full w-full cursor-pointer bg-transparent focus-visible:outline-none"
                    />
                  ))}
                </div>
              </div>

              {/* Clickable X-Axis Month Pills */}
              <div className="flex items-center justify-between px-0.5 mt-1.5 tabular-nums">
                {trendData.points.map((pt) => {
                  const isSelected = pt.idx === activePoint.idx;
                  return (
                    <button
                      key={pt.idx}
                      type="button"
                      onClick={() => setSelectedMonthIdx(pt.idx)}
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer",
                        isSelected
                          ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                          : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                      )}
                    >
                      {pt.label}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="py-8 text-center text-xs text-[var(--muted-foreground)]">
              Belum ada data tren bulanan.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
