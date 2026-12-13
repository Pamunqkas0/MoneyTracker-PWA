"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  X,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { SavOrIllustration } from "@/components/ui/illustrations";
import { formatDate, cn } from "@/lib/utils";
import { usePrivacy } from "@/components/providers/privacy-provider";
import type { TransactionRow } from "@/lib/supabase/types";
import { triggerHaptic } from "@/lib/haptics";

interface QuickSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transactions: TransactionRow[];
  onSelectTransaction?: (tx: TransactionRow) => void;
}

type TypeFilter = "all" | "expense" | "income" | "transfer";

const TYPE_FILTERS: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "expense", label: "Pengeluaran" },
  { id: "income", label: "Pemasukan" },
  { id: "transfer", label: "Transfer" },
];

export function QuickSearchDialog({
  open,
  onOpenChange,
  transactions,
  onSelectTransaction,
}: QuickSearchDialogProps) {
  const { isPrivacyMode, formatMoney } = usePrivacy();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setTypeFilter("all");
      setActiveIndex(-1);
    }
  }, [open]);

  // Shortcut ⌘K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const hasActiveFilter = query.trim().length > 0 || typeFilter !== "all";

  const filteredTransactions = useMemo(() => {
    const byType =
      typeFilter === "all"
        ? transactions
        : transactions.filter((tx) => tx.type === typeFilter);

    const q = query.toLowerCase().trim();
    if (!q) {
      return byType.slice(0, 10);
    }

    return byType.filter((tx) => {
      const nameMatch = tx.name?.toLowerCase().includes(q);
      const catMatch = tx.category?.toLowerCase().includes(q);
      const notesMatch = tx.notes?.toLowerCase().includes(q);
      const amountMatch = tx.amount.toString().includes(q);
      const dateMatch = tx.date?.toLowerCase().includes(q);
      return nameMatch || catMatch || notesMatch || amountMatch || dateMatch;
    });
  }, [transactions, query, typeFilter]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query, typeFilter]);

  const handleSelect = (tx: TransactionRow) => {
    triggerHaptic("selection");
    onSelectTransaction?.(tx);
    onOpenChange(false);
  };

  const handleReset = () => {
    triggerHaptic("light");
    setQuery("");
    setTypeFilter("all");
    inputRef.current?.focus();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredTransactions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev < filteredTransactions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : filteredTransactions.length - 1
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const target = filteredTransactions[activeIndex];
      if (target) handleSelect(target);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showHandle
        hideClose
        className="sm:max-w-[540px] p-0 overflow-hidden bg-[var(--surface-card)] border border-[var(--card-border)] rounded-t-[32px] sm:rounded-[36px] shadow-2xl flex flex-col max-h-[86svh] sm:max-h-[82vh]"
      >
        {/* Top Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-3 space-y-3 border-b border-[var(--card-border)] bg-[var(--surface-card)] shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <DialogTitle className="text-[17px] font-extrabold tracking-tight text-[var(--foreground)]">
                Cari Transaksi
              </DialogTitle>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--surface-inset)] text-[var(--text-secondary)] border border-[var(--card-border)]">
                ⌘K
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Tutup pencarian"
              className="w-8 h-8 rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--surface-inset)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 stroke-[2.2]" />
            </button>
          </div>

          {/* Tactile Inset Search Capsule */}
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] focus-within:ring-2 focus-within:ring-[#E85024] focus-within:border-[#E85024]/40 transition-all">
            <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Cari nama, kategori, atau nominal..."
              autoFocus
              aria-label="Kata kunci pencarian transaksi"
              className="w-full bg-transparent text-sm font-semibold text-[var(--foreground)] placeholder:text-[var(--text-secondary)] placeholder:font-normal focus:outline-none min-w-0"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="Hapus kata kunci"
                className="w-6 h-6 rounded-full bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--foreground)] flex items-center justify-center transition-colors cursor-pointer shrink-0 border border-[var(--card-border)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Type Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
            {TYPE_FILTERS.map((filter) => {
              const isActive = typeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setTypeFilter(filter.id);
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer",
                    isActive
                      ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-sm"
                      : "bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:text-[var(--foreground)] border border-[var(--card-border)]"
                  )}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transaction Result List */}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-6 sm:pb-5 space-y-2 scrollbar-thin">
          <div className="flex items-center justify-between px-1.5 pb-1">
            <span className="text-xs font-bold text-[var(--text-secondary)]">
              {hasActiveFilter
                ? `Hasil Pencarian (${filteredTransactions.length})`
                : "Transaksi Terbaru"}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              Ketuk untuk detail
            </span>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="rounded-[24px] bg-[var(--surface-inset)] border border-[var(--card-border)] px-5 py-8 flex flex-col items-center text-center">
              <SavOrIllustration
                variant="empty-transactions"
                size="sm"
                className="mb-3"
              />
              <p className="text-sm font-extrabold text-[var(--foreground)]">
                Transaksi tidak ditemukan
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-[260px]">
                Tidak ada catatan yang cocok dengan kata kunci atau filter saat ini.
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Pencarian
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTransactions.map((tx, idx) => {
                const isExpense = tx.type === "expense";
                const isIncome = tx.type === "income";
                const isSelected = idx === activeIndex;

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => handleSelect(tx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={cn(
                      "w-full text-left flex items-center justify-between gap-3 p-3 rounded-2xl transition-all cursor-pointer group border select-none active:scale-[0.99]",
                      isSelected
                        ? "bg-[var(--surface-inset)] border-[#E85024]/30 shadow-xs"
                        : "bg-[var(--surface-inset)]/65 hover:bg-[var(--surface-inset)] border-transparent hover:border-[var(--card-border)]"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <TactileIconBadge
                        variant={isIncome ? "lime" : isExpense ? "peach" : "blue"}
                        size="md"
                        shape="squircle"
                      >
                        {isIncome ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : isExpense ? (
                          <TrendingDown className="w-4 h-4" />
                        ) : (
                          <ArrowRightLeft className="w-4 h-4" />
                        )}
                      </TactileIconBadge>

                      <div className="min-w-0">
                        <p className="text-[13px] sm:text-sm font-bold text-[var(--foreground)] truncate group-hover:text-[#E85024] transition-colors">
                          {tx.name}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] mt-0.5 flex-wrap">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[var(--surface-card)] border border-[var(--card-border)] text-[10px] font-semibold capitalize leading-none">
                            {tx.category}
                          </span>
                          <span className="opacity-50">•</span>
                          <span className="whitespace-nowrap">
                            {formatDate(tx.date, "dd MMM yyyy")}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <p
                        className={cn(
                          "text-[13px] sm:text-sm font-black tabular-nums whitespace-nowrap",
                          isIncome
                            ? "text-[#2F6A0D] dark:text-[#C8F19A]"
                            : isExpense
                            ? "text-[var(--foreground)]"
                            : "text-[#1D4ED8] dark:text-[#93C5FD]"
                        )}
                      >
                        {isPrivacyMode
                          ? "*****"
                          : `${isIncome ? "+" : isExpense ? "-" : ""}${formatMoney(tx.amount)}`}
                      </p>
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--text-secondary)] opacity-0 sm:group-hover:opacity-100 transition-opacity hidden sm:block" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
