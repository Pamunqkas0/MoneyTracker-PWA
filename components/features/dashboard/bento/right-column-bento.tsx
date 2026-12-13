"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight as ArrowUpRightIcon,
  CandlestickChart,
  AreaChart as AreaIcon,
  Plus,
  TrendingUp,
  TrendingDown,
  Edit2,
  Trash2,
} from "lucide-react";
import type { FinancialSummary, MonthlyData } from "@/lib/types";
import type { BudgetItemRow, StockHoldingRow } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { DEFAULT_IDX_STOCKS } from "@/lib/stocks";
import { deleteStockHolding } from "@/app/actions";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { triggerHaptic } from "@/lib/haptics";

const TradingViewStockChart = dynamic(
  () =>
    import("@/components/features/stocks/tradingview-stock-chart").then(
      (mod) => mod.TradingViewStockChart
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[220px] w-full rounded-[20px] bg-[var(--surface-inset)] animate-pulse" />
    ),
  }
);

const StockHoldingDialog = dynamic(
  () =>
    import("@/components/features/stocks/stock-holding-dialog").then(
      (mod) => mod.StockHoldingDialog
    ),
  { ssr: false }
);

interface RightColumnBentoProps {
  summary: FinancialSummary;
  monthlyData?: MonthlyData[];
  budgetItems?: BudgetItemRow[];
  stockHoldings?: StockHoldingRow[];
}

export function RightColumnBento({
  summary,
  budgetItems = [],
  stockHoldings = [],
}: RightColumnBentoProps) {
  const router = useRouter();
  const { isPrivacyMode, formatMoney } = usePrivacy();
  const [selectedStock, setSelectedStock] = useState<string>(
    stockHoldings[0]?.symbol ? `IDX:${stockHoldings[0].symbol}` : "IDX:BBCA"
  );
  const [chartType, setChartType] = useState<"area" | "candlesticks">("area");
  const [activeTab, setActiveTab] = useState<"market" | "portfolio">("portfolio");

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHolding, setEditingHolding] = useState<StockHoldingRow | null>(null);

  // Perhitungan Portofolio Saham
  const totalStockInvestment = stockHoldings.reduce(
    (acc, item) => acc + item.shares_count * item.avg_buy_price,
    0
  );
  const totalStockValue = stockHoldings.reduce(
    (acc, item) => acc + item.shares_count * (item.current_price || item.avg_buy_price),
    0
  );
  const totalUnrealizedPL = totalStockValue - totalStockInvestment;
  const totalUnrealizedPLPct =
    totalStockInvestment > 0 ? (totalUnrealizedPL / totalStockInvestment) * 100 : 0;
  const isPortfolioProfit = totalUnrealizedPL >= 0;

  // Perhitungan Budget & Pengeluaran Riil
  const totalSpent = summary?.totalExpenses ?? 0;
  const totalBudget =
    budgetItems.length > 0
      ? budgetItems.reduce((acc, item) => acc + item.limit, 0)
      : (summary?.totalIncome ?? 0);
  const remainingBudget = Math.max(0, totalBudget - totalSpent);

  const handleOpenAddStock = () => {
    triggerHaptic("light");
    setEditingHolding(null);
    setDialogOpen(true);
  };

  const handleOpenEditStock = (holding: StockHoldingRow, e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic("light");
    setEditingHolding(holding);
    setDialogOpen(true);
  };

  const handleDeleteStock = async (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Hapus catatan saham "${name}" dari portofolio?`)) return;
    try {
      await deleteStockHolding(id);
      router.refresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="w-full rounded-[28px] sm:rounded-[32px] bg-[var(--surface-card)] border border-[var(--card-border)] shadow-xs p-5 flex flex-col gap-4 transition-colors">
      {/* ═════════ 1. HEADER & TAB SWITCHER ═════════ */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-black text-[var(--foreground)] tracking-tight leading-tight truncate">
            Saham & Pasar (IDX)
          </h2>
          <p className="text-[11px] font-semibold text-[var(--text-secondary)] mt-0.5">
            Pantau portofolio & grafik live
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setActiveTab("portfolio");
            }}
            className={cn(
              "px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap",
              activeTab === "portfolio"
                ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
            )}
          >
            Porto ({stockHoldings.length})
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setActiveTab("market");
            }}
            className={cn(
              "px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap",
              activeTab === "market"
                ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
            )}
          >
            Pasar
          </button>
        </div>
      </div>

      {/* ═════════ 2. SUB-VIEW PORTOFOLIO ═════════ */}
      {activeTab === "portfolio" && (
        <div className="flex flex-col gap-3">
          {/* Hero Portofolio Pastel Card */}
          <div
            className={cn(
              "rounded-[24px] p-4 border flex flex-col gap-2.5",
              isPortfolioProfit
                ? "bg-[#F4FCE6] dark:bg-[#1B3610]/55 border-[#D8F5A2]/80 dark:border-emerald-800/40"
                : "bg-[#FFF1E8] dark:bg-[#3B2118]/55 border-[#F5D5BE]/80 dark:border-orange-900/40"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
                Nilai Portofolio
              </span>
              <button
                type="button"
                onClick={handleOpenAddStock}
                className="h-8 px-3 rounded-full bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] text-xs font-bold flex items-center gap-1 shadow-2xs hover:opacity-90 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Saham</span>
              </button>
            </div>

            <p className="text-[clamp(1.45rem,5.8vw,1.85rem)] font-black text-[var(--foreground)] tracking-tight tabular-nums whitespace-nowrap leading-tight">
              {formatMoney(totalStockValue)}
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums whitespace-nowrap",
                  isPortfolioProfit
                    ? "bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2]"
                    : "bg-[#FFE8E0] dark:bg-[#3D1C14] text-[#C23B16] dark:text-[#FFA88C]"
                )}
              >
                {isPortfolioProfit ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {isPrivacyMode
                  ? "*****"
                  : `${isPortfolioProfit ? "+" : ""}${formatMoney(totalUnrealizedPL, true)} (${isPortfolioProfit ? "+" : ""}${totalUnrealizedPLPct.toFixed(1)}%)`}
              </span>

              <span className="rounded-full bg-[var(--surface-card)]/90 border border-[var(--card-border)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                Modal {formatMoney(totalStockInvestment, true)}
              </span>
            </div>
          </div>

          {/* Daftar Kepemilikan Saham */}
          {stockHoldings.length > 0 ? (
            <div className="flex flex-col gap-2">
              {stockHoldings.map((holding) => {
                const isSelected = selectedStock === `IDX:${holding.symbol}`;
                const sharesInLot = Math.round(holding.shares_count / 100);
                const curPrice = holding.current_price || holding.avg_buy_price;
                const marketValue = curPrice * holding.shares_count;
                const pl = (curPrice - holding.avg_buy_price) * holding.shares_count;
                const plPct =
                  holding.avg_buy_price > 0
                    ? ((curPrice - holding.avg_buy_price) / holding.avg_buy_price) * 100
                    : 0;
                const stockPreset = DEFAULT_IDX_STOCKS.find((s) => s.symbol === holding.symbol);

                return (
                  <div
                    key={holding.id}
                    onClick={() => {
                      triggerHaptic("light");
                      setSelectedStock(`IDX:${holding.symbol}`);
                    }}
                    className={cn(
                      "flex items-center justify-between gap-2.5 p-3 rounded-2xl border transition-all cursor-pointer select-none min-w-0",
                      isSelected
                        ? "bg-[var(--surface-card)] border-[#E85024] ring-1 ring-[#E85024]/30 shadow-2xs"
                        : "bg-[var(--surface-inset)] border-[var(--card-border)] hover:bg-[var(--surface-card)]"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TactileIconBadge
                        size="sm"
                        shape="squircle"
                        variant={pl >= 0 ? "lime" : "peach"}
                        style={
                          stockPreset?.color
                            ? { backgroundColor: stockPreset.color, color: "#FFFFFF", borderColor: "transparent" }
                            : undefined
                        }
                      >
                        <span className="font-black text-[9px] tracking-tight">
                          {holding.symbol.slice(0, 4)}
                        </span>
                      </TactileIconBadge>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-xs sm:text-[13px] text-[var(--foreground)]">
                            {holding.symbol}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[var(--surface-card)] border border-[var(--card-border)] text-[10px] font-bold text-[var(--text-secondary)] leading-none">
                            {sharesInLot} lot
                          </span>
                        </div>
                        <p className="text-[11px] font-bold tabular-nums mt-0.5 whitespace-nowrap">
                          <span
                            className={cn(
                              pl >= 0
                                ? "text-[#166534] dark:text-[#D8F5A2]"
                                : "text-[#C23B16] dark:text-[#FFA88C]"
                            )}
                          >
                            {isPrivacyMode
                              ? "*****"
                              : `${pl >= 0 ? "+" : ""}${plPct.toFixed(1)}% (${formatMoney(pl, true)})`}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-black text-[var(--foreground)] tabular-nums whitespace-nowrap">
                        {formatMoney(marketValue, true)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => handleOpenEditStock(holding, e)}
                          className="w-7 h-7 rounded-full bg-[var(--surface-card)] border border-[var(--card-border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
                          title="Edit Saham"
                          aria-label={`Edit ${holding.symbol}`}
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteStock(holding.id, holding.symbol, e)}
                          className="w-7 h-7 rounded-full bg-[var(--surface-card)] border border-[var(--card-border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-rose-600 transition-colors cursor-pointer"
                          title="Hapus Saham"
                          aria-label={`Hapus ${holding.symbol}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-[var(--surface-inset)] border border-dashed border-[var(--card-border)] flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Belum ada saham tercatat
              </span>
              <button
                type="button"
                onClick={handleOpenAddStock}
                className="px-3 py-1.5 rounded-full bg-[#E85024] text-white text-[11px] font-bold hover:bg-[#D44319] transition-colors cursor-pointer shrink-0"
              >
                + Catat
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═════════ 3. SUB-VIEW PANTAUAN PASAR ═════════ */}
      {activeTab === "market" && (
        <div className="p-1.5 rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {DEFAULT_IDX_STOCKS.map((stock) => {
            const stockId = `IDX:${stock.symbol}`;
            const isSelected = selectedStock === stockId;
            return (
              <button
                key={stock.symbol}
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  setSelectedStock(stockId);
                }}
                className={cn(
                  "flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl transition-all duration-150 cursor-pointer shrink-0 min-w-[52px]",
                  isSelected
                    ? "bg-[var(--surface-card)] shadow-2xs ring-1 ring-[#E85024]"
                    : "opacity-70 hover:opacity-100 hover:bg-[var(--surface-card)]/60"
                )}
              >
                <TactileIconBadge
                  size="sm"
                  shape="circle"
                  variant="white"
                  style={{ backgroundColor: stock.color, color: "#FFFFFF", borderColor: "transparent" }}
                >
                  <span className="font-black text-[9px] tracking-tight">
                    {stock.badge}
                  </span>
                </TactileIconBadge>
                <span className="text-[10px] font-bold text-[var(--foreground)] truncate max-w-[48px]">
                  {stock.symbol}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ═════════ 4. GRAFIK LIVE TRADINGVIEW ═════════ */}
      <div className="rounded-[24px] bg-[var(--surface-inset)] border border-[var(--card-border)] p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="text-[11px] font-bold text-[var(--text-secondary)] truncate">
              Grafik Live: <strong className="text-[var(--foreground)]">{selectedStock}</strong>
            </span>
          </div>

          <div className="inline-flex items-center gap-0.5 bg-[var(--surface-card)] p-0.5 rounded-full border border-[var(--card-border)] shrink-0">
            <button
              type="button"
              onClick={() => setChartType("area")}
              title="Area Chart"
              aria-label="Grafik Area"
              className={cn(
                "p-1.5 rounded-full transition-all cursor-pointer",
                chartType === "area"
                  ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
              )}
            >
              <AreaIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setChartType("candlesticks")}
              title="Candlestick Chart"
              aria-label="Grafik Candlestick"
              className={cn(
                "p-1.5 rounded-full transition-all cursor-pointer",
                chartType === "candlesticks"
                  ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
              )}
            >
              <CandlestickChart className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="w-full rounded-2xl overflow-hidden bg-[var(--surface-card)] border border-[var(--card-border)]">
          <TradingViewStockChart
            symbol={selectedStock}
            chartType={chartType}
            height={220}
          />
        </div>
      </div>

      {/* ═════════ 5. RINGKASAN BUDGET BULAN INI ═════════ */}
      <div className="rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-4 min-w-0">
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wide block">
              Terpakai
            </span>
            <span className="text-xs sm:text-sm font-black text-[var(--foreground)] tabular-nums whitespace-nowrap block">
              {formatMoney(totalSpent, true)}
            </span>
          </div>

          <div className="h-6 w-px bg-[var(--card-border)] shrink-0" />

          <div className="min-w-0">
            <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wide block">
              Budget
            </span>
            <span className="text-xs sm:text-sm font-black text-[var(--foreground)] tabular-nums whitespace-nowrap block">
              {totalBudget > 0 ? formatMoney(totalBudget, true) : "Belum diatur"}
            </span>
          </div>
        </div>

        <Link
          href="/dashboard/budget"
          className="px-3 py-1.5 rounded-full bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2] hover:brightness-95 font-extrabold text-[11px] flex items-center gap-1 transition-all whitespace-nowrap shrink-0 tabular-nums"
          title="Sisa Anggaran"
        >
          <span>{formatMoney(remainingBudget, true)}</span>
          <ArrowUpRightIcon className="w-3.5 h-3.5 stroke-[2.5]" />
        </Link>
      </div>

      {/* ── Modal Dialog Catat Saham ── */}
      {dialogOpen && (
        <StockHoldingDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          holding={editingHolding}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}
