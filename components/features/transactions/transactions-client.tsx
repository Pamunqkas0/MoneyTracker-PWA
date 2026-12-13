"use client";

import { useState, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { m, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Download,
  Upload,
  FileText,
  Calendar,
  FilterX,
  SlidersHorizontal,
  X,
  CreditCard,
  Trash2,
  Square,
  CheckSquare,
  ChevronDown,
  PiggyBank,
  BarChart3,
  LineChart,
  LayoutGrid,
  Plus,
  ArrowRightLeft,
  Sparkles,
  Wallet,
  CircleCheck,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { removeTransaction, deleteMultipleTransactions } from "@/app/actions";
const EditTransactionDialog = dynamic(
  () =>
    import("@/components/features/transactions/edit-transaction-dialog").then(
      (mod) => mod.EditTransactionDialog
    ),
  { ssr: false }
);
const TransactionDialog = dynamic(
  () =>
    import("@/components/features/transactions/transaction-dialog").then(
      (mod) => mod.TransactionDialog
    ),
  { ssr: false }
);
const ImportCsvDialog = dynamic(
  () =>
    import("@/components/features/transactions/import-csv-dialog").then(
      (mod) => mod.ImportCsvDialog
    ),
  { ssr: false }
);
import { AppTopHeader } from "@/components/layout/app-top-header";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { AppPagination } from "@/components/ui/app-pagination";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { SavOrIllustration, EditorialCornerBackdrop } from "@/components/ui/illustrations";
import { AnimatedEmoji } from "@/components/ui/animated-emoji";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { TransactionRow, BankAccountRow } from "@/lib/supabase/types";
import type { TransactionType } from "@/lib/types";
import type { AvailableTransactionCategories } from "@/lib/supabase/queries";

const PAGE_SIZE = 10;

type DeleteTarget =
  | { type: "single"; id: string }
  | { type: "bulk"; ids: string[] };

const MONTHS = [
  { value: 0, label: "Januari" },
  { value: 1, label: "Februari" },
  { value: 2, label: "Maret" },
  { value: 3, label: "April" },
  { value: 4, label: "Mei" },
  { value: 5, label: "Juni" },
  { value: 6, label: "Juli" },
  { value: 7, label: "Agustus" },
  { value: 8, label: "September" },
  { value: 9, label: "Oktober" },
  { value: 10, label: "November" },
  { value: 11, label: "Desember" },
];

const YEARS = [2024, 2025, 2026, 2027];

interface TransactionsClientProps {
  name: string;
  username: string;
  initialTransactions: TransactionRow[];
  bankAccounts: BankAccountRow[];
  availableCategories: AvailableTransactionCategories;
  currentMonth: number;
  currentYear: number;
}

export function TransactionsClient({
  name,
  username,
  initialTransactions,
  bankAccounts,
  availableCategories,
  currentMonth: initialMonth,
  currentYear: initialYear,
}: TransactionsClientProps) {
  const router = useRouter();
  const { isPrivacyMode, formatMoney } = usePrivacy();
  const [currentMonth, setCurrentMonth] = useState(initialMonth);
  const [currentYear, setCurrentYear] = useState(initialYear);

  useEffect(() => {
    setCurrentMonth(initialMonth);
    setCurrentYear(initialYear);
  }, [initialMonth, initialYear]);

  const handlePeriodChange = (month: number, year: number) => {
    setCurrentMonth(month);
    setCurrentYear(year);
    router.push(`/dashboard/transactions?month=${month}&year=${year}`);
  };

  const BANK_MAP = useMemo(() => {
    return Object.fromEntries(bankAccounts.map((b) => [b.id, b]));
  }, [bankAccounts]);

  const totalBankBalance = useMemo(() => {
    return bankAccounts.reduce((sum, b) => sum + (b.balance || 0), 0);
  }, [bankAccounts]);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [bankFilter, setBankFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date_desc" | "date_asc" | "amount_desc" | "amount_asc">("date_desc");
  const [page, setPage] = useState(1);
  const [chartMode, setChartMode] = useState<"net" | "flow">("net");
  const [selectedChartDay, setSelectedChartDay] = useState<number | null>(null);
  
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<TransactionRow | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteFeedback, setDeleteFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  const handleFilterChange = (setter: (v: any) => void, val: any) => {
    setter(val);
    setPage(1);
  };

  const hasLiveTransactions = initialTransactions.length > 0;

  // Filter & Sort All Transactions for Current Period
  const filteredAndSorted = useMemo(() => {
    let result = [...initialTransactions];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (tx) =>
          tx.name.toLowerCase().includes(q) ||
          (tx.notes && tx.notes.toLowerCase().includes(q)) ||
          (availableCategories.bySlug[tx.category]?.name && availableCategories.bySlug[tx.category].name.toLowerCase().includes(q))
      );
    }

    if (typeFilter !== "all") result = result.filter((tx) => tx.type === typeFilter);
    if (categoryFilter !== "all") result = result.filter((tx) => tx.category === categoryFilter);
    if (bankFilter !== "all") {
      result = result.filter(
        (tx) => tx.bank_account_id === bankFilter || tx.transfer_account_id === bankFilter
      );
    }

    result.sort((a, b) => {
      if (sortBy === "date_desc") return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortBy === "date_asc") return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (sortBy === "amount_desc") return b.amount - a.amount;
      if (sortBy === "amount_asc") return a.amount - b.amount;
      return 0;
    });

    return result;
  }, [initialTransactions, search, typeFilter, categoryFilter, bankFilter, sortBy, availableCategories]);

  // Real Financial Statistics
  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    let transfer = 0;

    initialTransactions.forEach((tx) => {
      if (tx.type === "income") income += tx.amount;
      else if (tx.type === "expense") expense += tx.amount;
      else if (tx.type === "transfer") transfer += tx.amount;
    });

    const net = income - expense;
    const isCurrentMonthActive =
      currentMonth === new Date().getMonth() && currentYear === new Date().getFullYear();
    const daysElapsed = isCurrentMonthActive
      ? Math.max(1, new Date().getDate())
      : new Date(currentYear, currentMonth + 1, 0).getDate();

    const burnRateDaily = expense > 0 ? expense / daysElapsed : 0;
    const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;
    const runwayMonths =
      expense > 0 ? Math.max(1, Math.round(totalBankBalance / expense)) : totalBankBalance > 0 ? 12 : 0;

    return {
      income,
      expense,
      transfer,
      net,
      savingsRate,
      runwayMonths,
      burnRateDaily,
      burnRateTotal: expense,
      burnRateBudget: income > 0 ? income : expense,
      hasIncome: income > 0,
      hasExpense: expense > 0,
    };
  }, [initialTransactions, currentMonth, currentYear, totalBankBalance]);

  // Real Category Spending Breakdown
  const categorySpending = useMemo(() => {
    const map: Record<string, number> = {};
    let totalExp = 0;

    initialTransactions.forEach((tx) => {
      if (tx.type === "expense") {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
        totalExp += tx.amount;
      }
    });

    const items = Object.entries(map).map(([catSlug, amount]) => {
      const meta = availableCategories.bySlug[catSlug] || {
        name: catSlug,
        emoji: "🏷️",
        color: "#E85024",
      };
      const percentage = totalExp > 0 ? Math.round((amount / totalExp) * 100) : 0;
      return {
        slug: catSlug,
        name: meta.name,
        emoji: meta.emoji,
        color: meta.color || "#E85024",
        amount,
        percentage,
      };
    });

    items.sort((a, b) => b.amount - a.amount);
    return { items, totalExp };
  }, [initialTransactions, availableCategories]);

  // Real Cumulative Cashflow Sparkline Data
  const sparklineData = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const dailyNetMap: Record<number, number> = {};
    const dailyFlowMap: Record<number, number> = {};

    for (let d = 1; d <= daysInMonth; d++) {
      dailyNetMap[d] = 0;
      dailyFlowMap[d] = 0;
    }

    initialTransactions.forEach((tx) => {
      const txDate = new Date(tx.date);
      const d = txDate.getDate();
      if (d >= 1 && d <= daysInMonth) {
        if (tx.type === "income") {
          dailyNetMap[d] += tx.amount;
          dailyFlowMap[d] += tx.amount;
        } else if (tx.type === "expense") {
          dailyNetMap[d] -= tx.amount;
          dailyFlowMap[d] += tx.amount;
        }
      }
    });

    let runningNet = 0;
    const values: { day: number; val: number }[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      if (chartMode === "net") {
        runningNet += dailyNetMap[d];
        values.push({ day: d, val: runningNet });
      } else {
        values.push({ day: d, val: dailyFlowMap[d] });
      }
    }

    const allVals = values.map((v) => v.val);
    const maxVal = Math.max(...allVals, 1000);
    const minVal = Math.min(...allVals, 0);
    const range = Math.max(maxVal - minVal, 1000);

    let peakItem = values[0];
    values.forEach((v) => {
      if (v.val > peakItem.val) peakItem = v;
    });

    const step = Math.max(1, Math.floor(daysInMonth / 6));
    const sampleDays = [
      1,
      Math.min(daysInMonth, 1 + step),
      Math.min(daysInMonth, 1 + step * 2),
      Math.min(daysInMonth, 1 + step * 3),
      Math.min(daysInMonth, 1 + step * 4),
      Math.min(daysInMonth, 1 + step * 5),
      daysInMonth,
    ];
    const uniqueSampleDays = Array.from(new Set(sampleDays)).sort((a, b) => a - b);

    const width = 500;
    const height = 130;
    const padX = 25;
    const chartWidth = width - padX * 2;

    const points = uniqueSampleDays.map((d) => {
      const item = values.find((v) => v.day === d) || { day: d, val: 0 };
      const x = padX + ((d - 1) / (daysInMonth - 1 || 1)) * chartWidth;
      const normalized = (item.val - minVal) / range;
      const y = height - 20 - normalized * (height - 44);
      return {
        day: d,
        label: d < 10 ? `0${d}` : `${d}`,
        val: item.val,
        x,
        y,
        isPeak: d === peakItem.day,
      };
    });

    const peakX = padX + ((peakItem.day - 1) / (daysInMonth - 1 || 1)) * chartWidth;
    const peakNorm = (peakItem.val - minVal) / range;
    const peakY = height - 20 - peakNorm * (height - 44);
    const peakPoint = {
      day: peakItem.day,
      label: `${peakItem.day < 10 ? `0${peakItem.day}` : peakItem.day}`,
      val: peakItem.val,
      x: peakX,
      y: peakY,
      isPeak: true,
    };

    let dPath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      dPath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const area = `${dPath} L ${points[points.length - 1].x} 120 L ${points[0].x} 120 Z`;

    return {
      path: dPath,
      area,
      points,
      peakPoint,
      height,
      hasData: initialTransactions.length > 0,
    };
  }, [initialTransactions, currentMonth, currentYear, chartMode]);

  // Real Pagination
  const totalPages = Math.ceil(filteredAndSorted.length / PAGE_SIZE) || 1;
  const paginatedTransactions = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredAndSorted.slice(start, start + PAGE_SIZE);
  }, [filteredAndSorted, page]);

  // Real Grouped Display Transactions by Date
  const groupedDisplayTransactions = useMemo(() => {
    const groupsMap: Record<string, { groupLabel: string; netAmount: number; items: TransactionRow[] }> = {};
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    paginatedTransactions.forEach((tx) => {
      const txDate = tx.date;
      if (!groupsMap[txDate]) {
        let dayLabel = formatDate(txDate, "dd MMMM yyyy");
        if (txDate === todayStr) {
          dayLabel = `Hari Ini • ${formatDate(txDate, "dd MMM yyyy")}`;
        } else if (txDate === yesterdayStr) {
          dayLabel = `Kemarin • ${formatDate(txDate, "dd MMM yyyy")}`;
        }

        groupsMap[txDate] = {
          groupLabel: dayLabel,
          netAmount: 0,
          items: [],
        };
      }

      groupsMap[txDate].items.push(tx);
      if (tx.type === "income") groupsMap[txDate].netAmount += tx.amount;
      else if (tx.type === "expense") groupsMap[txDate].netAmount -= tx.amount;
    });

    return Object.values(groupsMap);
  }, [paginatedTransactions]);

  const handleDelete = async (id: string) => {
    if (deletingId || isBulkDeleting) return;
    setDeleteTarget({ type: "single", id });
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0 || isBulkDeleting) return;
    setDeleteTarget({ type: "bulk", ids: Array.from(selectedIds) });
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deletingId || isBulkDeleting) return;
    const target = deleteTarget;
    const isBulk = target.type === "bulk";
    if (isBulk) setIsBulkDeleting(true);
    else setDeletingId(target.id);

    try {
      const res = isBulk
        ? await deleteMultipleTransactions(target.ids)
        : await removeTransaction(target.id);
      if (res && !res.success) {
        setDeleteFeedback({ type: "error", message: res.error || "Gagal menghapus transaksi." });
      } else {
        if (isBulk) {
          setSelectedIds(new Set());
          setDeleteFeedback({ type: "success", message: `${target.ids.length} transaksi berhasil dihapus.` });
        } else {
          setSelectedIds((prev) => {
            const next = new Set(prev);
            next.delete(target.id);
            return next;
          });
          setDeleteFeedback({ type: "success", message: "Transaksi berhasil dihapus." });
        }
      }
    } catch {
      setDeleteFeedback({ type: "error", message: "Terjadi kesalahan saat menghapus transaksi." });
    } finally {
      setDeleteTarget(null);
      setDeletingId(null);
      setIsBulkDeleting(false);
    }
  };

  useEffect(() => {
    if (!deleteFeedback) return;
    const timeout = window.setTimeout(() => setDeleteFeedback(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [deleteFeedback]);

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const handleExportCSV = () => {
    if (filteredAndSorted.length === 0) {
      alert("Tidak ada transaksi untuk diekspor.");
      return;
    }

    const headers = ["Tanggal", "Nama Transaksi", "Tipe", "Kategori", "Rekening", "Nominal (Rp)", "Catatan"];
    const rows = filteredAndSorted.map((tx) => [
      tx.date,
      `"${(tx.name || "").replace(/"/g, '""')}"`,
      tx.type === "income" ? "Pemasukan" : tx.type === "transfer" ? "Transfer" : "Pengeluaran",
      `"${(availableCategories.bySlug[tx.category]?.name || tx.category || "").replace(/"/g, '""')}"`,
      `"${(BANK_MAP[tx.bank_account_id]?.name || tx.bank_account_id || "Dompet").replace(/"/g, '""')}"`,
      tx.amount,
      `"${(tx.notes || "").replace(/"/g, '""')}"`,
    ]);

    const bankSuffix =
      bankFilter !== "all" && BANK_MAP[bankFilter]?.name
        ? `_${BANK_MAP[bankFilter].name.replace(/\s+/g, "_")}`
        : "";
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `Transaksi_${MONTHS[currentMonth]?.label}_${currentYear}${bankSuffix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    if (filteredAndSorted.length === 0) {
      alert("Tidak ada transaksi untuk dicetak.");
      return;
    }

    const filteredIncome = filteredAndSorted
      .filter((tx) => tx.type === "income")
      .reduce((sum, tx) => sum + tx.amount, 0);
    const filteredExpense = filteredAndSorted
      .filter((tx) => tx.type === "expense")
      .reduce((sum, tx) => sum + tx.amount, 0);
    const filteredNet = filteredIncome - filteredExpense;

    const periodLabel = `${MONTHS[currentMonth]?.label || ""} ${currentYear}`;
    const bankLabel =
      bankFilter !== "all" ? BANK_MAP[bankFilter]?.name || "Rekening Terpilih" : "Semua Rekening";

    const rowsHtml = filteredAndSorted
      .map((tx) => {
        const typeLabel =
          tx.type === "income" ? "Pemasukan" : tx.type === "transfer" ? "Transfer" : "Pengeluaran";
        const catLabel = availableCategories.bySlug[tx.category]?.name || tx.category || "-";
        const accountLabel = BANK_MAP[tx.bank_account_id]?.name || "Dompet";
        const sign = tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "";
        const amountColor =
          tx.type === "income" ? "#166534" : tx.type === "transfer" ? "#1D4ED8" : "#18181B";

        return `
          <tr>
            <td>${escapeHtml(formatDate(tx.date, "dd MMM yyyy"))}</td>
            <td>
              <div class="tx-name">${escapeHtml(tx.name || "-")}</div>
              ${tx.notes ? `<div class="tx-note">${escapeHtml(tx.notes)}</div>` : ""}
            </td>
            <td>${escapeHtml(catLabel)}</td>
            <td>${escapeHtml(accountLabel)}</td>
            <td>${escapeHtml(typeLabel)}</td>
            <td class="num" style="color:${amountColor}">${sign}${escapeHtml(formatCurrency(tx.amount))}</td>
          </tr>
        `;
      })
      .join("");

    const printWindow = window.open("", "_blank", "width=960,height=720");
    if (!printWindow) {
      alert("Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan PDF.");
      return;
    }

    printWindow.document.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Transaksi ${escapeHtml(periodLabel)} - SavOr</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #18181B;
      background: #FFFFFF;
      margin: 0;
      padding: 28px;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #F2EFE9;
      padding-bottom: 16px;
      margin-bottom: 20px;
    }
    .brand { font-size: 20px; font-weight: 900; letter-spacing: -0.02em; }
    .brand span { color: #E85024; }
    .meta { text-align: right; color: #6B6B73; font-size: 11px; }
    .cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 20px;
    }
    .card {
      border: 1px solid #E5E1D8;
      border-radius: 14px;
      padding: 12px 14px;
      background: #FAF8F5;
    }
    .card-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #6B6B73; }
    .card-value { font-size: 16px; font-weight: 800; margin-top: 4px; font-variant-numeric: tabular-nums; }
    table { width: 100%; border-collapse: collapse; }
    th {
      text-align: left;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #6B6B73;
      border-bottom: 1.5px solid #E5E1D8;
      padding: 8px 6px;
    }
    th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; font-weight: 700; }
    td {
      padding: 9px 6px;
      border-bottom: 1px solid #F2EFE9;
      vertical-align: top;
    }
    .tx-name { font-weight: 700; color: #18181B; }
    .tx-note { font-size: 10px; color: #6B6B73; margin-top: 2px; }
    .footer {
      margin-top: 22px;
      font-size: 10px;
      color: #6B6B73;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { padding: 0; }
      @page { margin: 14mm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Sav<span>O</span>r</div>
      <div style="font-weight:700;margin-top:4px;">Laporan Ringkas Transaksi</div>
    </div>
    <div class="meta">
      <div><strong>Periode:</strong> ${escapeHtml(periodLabel)}</div>
      <div><strong>Rekening:</strong> ${escapeHtml(bankLabel)}</div>
      <div><strong>Total Data:</strong> ${filteredAndSorted.length} transaksi</div>
    </div>
  </div>
  <div class="cards">
    <div class="card">
      <div class="card-label">Total Pemasukan</div>
      <div class="card-value" style="color:#166534;">+${escapeHtml(formatCurrency(filteredIncome))}</div>
    </div>
    <div class="card">
      <div class="card-label">Total Pengeluaran</div>
      <div class="card-value" style="color:#18181B;">-${escapeHtml(formatCurrency(filteredExpense))}</div>
    </div>
    <div class="card">
      <div class="card-label">Arus Kas Bersih</div>
      <div class="card-value" style="color:${filteredNet >= 0 ? "#166534" : "#B91C1C"};">${filteredNet >= 0 ? "+" : ""}${escapeHtml(formatCurrency(filteredNet))}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Tanggal</th>
        <th>Transaksi</th>
        <th>Kategori</th>
        <th>Rekening</th>
        <th>Tipe</th>
        <th class="num">Nominal</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="footer">
    <span>Dicetak dari SavOr MoneyTracker</span>
    <span>${escapeHtml(new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }))}</span>
  </div>
  <script>
    window.onload = function() {
      window.focus();
      window.print();
    };
  </script>
</body>
</html>`);
    printWindow.document.close();
  };

  const resetAllFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setCategoryFilter("all");
    setBankFilter("all");
    setSortBy("date_desc");
    setPage(1);
  };

  const hasActiveFilters = search || typeFilter !== "all" || categoryFilter !== "all" || bankFilter !== "all" || sortBy !== "date_desc";

  return (
    <div className="min-h-screen bg-[#F7F4EE] dark:bg-[#0b0f1a] text-[#18181B] dark:text-[#f1f5f9] px-3 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:p-5 md:p-6 lg:p-8 flex justify-center items-start selection:bg-brand-orange/20">
      <m.div
        initial={{ opacity: 0.98, y: 0 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.1, ease: "easeOut" }}
        className="w-full max-w-xl md:max-w-2xl lg:max-w-7xl rounded-[32px] sm:rounded-[36px] bg-white dark:bg-slate-900 border border-black/[0.04] dark:border-slate-800 p-4 sm:p-7 md:p-8 lg:p-10 shadow-xs flex flex-col gap-5 sm:gap-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start"
      >
        <div className="hidden lg:block lg:col-span-12">
          <DashboardHeader
            username={username}
            bankAccounts={bankAccounts}
            availableCategories={availableCategories}
          />
        </div>
        
        {/* ══════════════════════════════════════════════════════════
            1. APP TOP HEADER (CONSISTENT REUSABLE COMPONENT)
           ══════════════════════════════════════════════════════════ */}
        <AppTopHeader name={name} username={username} />

        {/* ══════════════════════════════════════════════════════════
            2. PAGE TITLE & CLEAN UNIFIED TIME CONTROLS
           ══════════════════════════════════════════════════════════ */}
        <header className="flex flex-col gap-3 pt-0.5 lg:col-span-12">
          {/* Row 1: Title & Live Status + Export Pill */}
          <div className="flex items-start justify-between gap-2 sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="min-w-0 text-xl sm:text-2xl font-black text-[#18181B] dark:text-white tracking-tight leading-tight">
                  Arus Kas & Transaksi
                </h1>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="hidden xs:inline">Realtime</span>
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-stone-500 dark:text-slate-400 font-medium mt-0.5">
                {hasLiveTransactions ? `${filteredAndSorted.length} transaksi terekam` : "Belum ada transaksi"}
              </p>
            </div>

            {/* Import, Export CSV & PDF Pills */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsImportOpen(true)}
                className="rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5 shadow-2xs hover:bg-[var(--surface-muted)] active:scale-95 transition-all cursor-pointer"
                title="Import Mutasi CSV"
              >
                <Upload className="w-3.5 h-3.5 text-[#0E93B0]" />
                <span className="hidden xs:inline">Import</span>
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                disabled={!hasLiveTransactions || filteredAndSorted.length === 0}
                className="rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5 shadow-2xs hover:bg-[var(--surface-muted)] active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                title="Ekspor CSV"
              >
                <Download className="w-3.5 h-3.5 text-[#E85024]" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportPDF}
                disabled={!hasLiveTransactions || filteredAndSorted.length === 0}
                className="rounded-full bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 shadow-2xs hover:opacity-90 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                title="Cetak atau Simpan PDF"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </div>
          </div>

          {/* Row 2: Unified Period & Timeframe Selector Toolbar */}
          <div className="flex items-center justify-between gap-1.5 bg-gradient-to-r from-orange-50/80 via-surface-muted/50 to-amber-50/80 dark:from-slate-800/80 dark:via-slate-800/60 dark:to-orange-950/20 p-1 rounded-2xl border border-orange-100/70 dark:border-slate-700/50 shadow-inner">
            {/* Quick Period Tabs */}
            <div className="flex items-center gap-1">
              {[
                {
                  id: "current_month",
                  label: "Bulan Ini",
                  onClick: () => {
                    const now = new Date();
                    handlePeriodChange(now.getMonth(), now.getFullYear());
                  },
                  active: currentMonth === new Date().getMonth() && currentYear === new Date().getFullYear(),
                },
                {
                  id: "last_month",
                  label: "Bulan Lalu",
                  onClick: () => {
                    const now = new Date();
                    const lastM = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
                    const lastY = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
                    handlePeriodChange(lastM, lastY);
                  },
                  active:
                    currentMonth === (new Date().getMonth() === 0 ? 11 : new Date().getMonth() - 1) &&
                    currentYear === (new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear()),
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={tab.onClick}
                  className={cn(
                    "px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap text-xs",
                    tab.active
                      ? "bg-[#1A1A1A] text-white dark:bg-white dark:text-stone-900 shadow-xs"
                      : "text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Custom Month/Year Dropdown Picker */}
            <div className="relative shrink-0">
              <Select
                value={`${currentMonth}-${currentYear}`}
                onValueChange={(val) => {
                  const [m, y] = val.split("-").map(Number);
                  handlePeriodChange(m, y);
                }}
              >
                <SelectTrigger className="h-8 rounded-xl bg-white dark:bg-slate-800 border-black/[0.04] dark:border-slate-700 px-2.5 text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5 shadow-2xs cursor-pointer">
                  <Calendar className="w-3.5 h-3.5 text-[#E85024] shrink-0" />
                  <span className="truncate">
                    {MONTHS[currentMonth]?.label?.slice(0, 3)} {currentYear}
                  </span>
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-stone-200 dark:border-slate-800 dark:bg-slate-900 shadow-xl max-h-[260px]">
                  {YEARS.map((y) =>
                    MONTHS.map((m) => (
                      <SelectItem key={`${m.value}-${y}`} value={`${m.value}-${y}`} className="text-xs font-semibold rounded-xl cursor-pointer">
                        {m.label} {y}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
        </header>

        <div className="flex min-w-0 flex-col gap-5 sm:gap-6 lg:col-span-5">

        {/* ══════════════════════════════════════════════════════════
            3. HERO BENTO: SALDO KAS BERSIH (REAL METRICS)
           ══════════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden rounded-3xl bg-white p-4 shadow-xs border border-black/[0.03] flex flex-col gap-4 transition-colors dark:bg-[#1C1E23] dark:border-white/[0.06] sm:p-6">
          {/* Top Hero: Left Metrics + Right Squircle Illustration (Zero Overlap) */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                Saldo Kas Bersih
              </span>
              <h2 className="text-[clamp(1.35rem,5.8vw,2.15rem)] lg:text-4xl font-black text-[#18181B] dark:text-white tracking-tight tabular-nums whitespace-nowrap leading-tight">
                {isPrivacyMode ? "*****" : `${stats.net >= 0 ? "+" : ""}${formatMoney(stats.net, false)}`}
              </h2>
              <div className="pt-0.5">
                <div
                  className={cn(
                    "font-bold text-[11px] px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 border whitespace-nowrap",
                    stats.net >= 0
                      ? "bg-[#ECFDC5] border-[#D8F5A2]/70 dark:bg-emerald-950/50 dark:border-emerald-800/50 text-[#166534] dark:text-emerald-200"
                      : "bg-[#FFE2D9] border-[#FDD5C1]/70 dark:bg-rose-950/50 dark:border-rose-800/50 text-[#E85024] dark:text-rose-200"
                  )}
                >
                  {stats.net >= 0 ? (
                    <TrendingUp className="w-3 h-3 stroke-[2.5]" />
                  ) : (
                    <TrendingDown className="w-3 h-3 stroke-[2.5]" />
                  )}
                  <span>
                    {stats.savingsRate >= 0 ? `+${stats.savingsRate}%` : `${stats.savingsRate}%`} Tabungan
                  </span>
                </div>
              </div>
            </div>

            {/* Tilted Editorial Squircle Illustration */}
            <div
              aria-hidden="true"
              className="pointer-events-none shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-[26px] -rotate-3 overflow-hidden bg-[#F5F1E8] dark:bg-[#232938] ring-1 ring-black/[0.04] dark:ring-white/[0.08] p-1"
            >
              <img
                src="/illustrations/empty-transactions.webp"
                alt=""
                width={160}
                height={160}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain rotate-3 mix-blend-multiply dark:mix-blend-normal"
              />
            </div>
          </div>

          {/* Dual Mini Summary Cards (SavOr Dual Metric Style with Real Cashflow Ratio) */}
          {(() => {
            const totalFlow = stats.income + stats.expense;
            const incomePct = totalFlow > 0 ? Math.round((stats.income / totalFlow) * 100) : 0;
            const expensePct = totalFlow > 0 ? Math.round((stats.expense / totalFlow) * 100) : 0;

            return (
              <div className="relative z-10 grid grid-cols-2 gap-3">
                {/* Pemasukan */}
                <div className="min-w-0 rounded-[22px] border border-[#D8F5A2]/70 bg-[#F4FCE6] p-3.5 sm:p-4 flex flex-col justify-between gap-3 dark:border-emerald-800/40 dark:bg-[#1B3610]/45 transition-colors">
                  <div className="flex items-center justify-between gap-1.5">
                    <TactileIconBadge size="sm" shape="circle" variant="lime">
                      <TrendingUp className="w-4 h-4 stroke-[2.25]" />
                    </TactileIconBadge>
                    <span className="rounded-full bg-[#D8F5A2] dark:bg-[#1B3610] px-2 py-0.5 text-[10px] font-black tabular-nums text-[#166534] dark:text-[#D8F5A2]">
                      {incomePct}%
                    </span>
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                      Pemasukan
                    </span>
                    <p className="mt-0.5 text-[clamp(0.85rem,3.9vw,1.25rem)] font-black text-[#18181B] dark:text-white tabular-nums whitespace-nowrap tracking-tight leading-tight">
                      {formatMoney(stats.income, false)}
                    </p>
                  </div>

                  {/* SavOr Progress Bar with 2px Ink Divider */}
                  <div className="flex items-center gap-1 w-full h-2.5" aria-hidden="true">
                    {incomePct > 0 && (
                      <div
                        className="h-full rounded-full bg-[#7BD93A] transition-[width] duration-500"
                        style={{ width: `${incomePct}%` }}
                      />
                    )}
                    <div className="w-[2px] h-full rounded-full bg-[#1A1A1A] dark:bg-[#F5F3EE] shrink-0" />
                    <div className="h-full flex-1 rounded-full bg-black/[0.06] dark:bg-white/10" />
                  </div>
                </div>

                {/* Pengeluaran */}
                <div className="min-w-0 rounded-[22px] border border-[#F5D5BE]/80 bg-[#FFF3EE] p-3.5 sm:p-4 flex flex-col justify-between gap-3 dark:border-orange-900/40 dark:bg-[#3B2118]/45 transition-colors">
                  <div className="flex items-center justify-between gap-1.5">
                    <TactileIconBadge size="sm" shape="circle" variant="peach">
                      <TrendingDown className="w-4 h-4 stroke-[2.25] text-[#E85024] dark:text-[#FFA88C]" />
                    </TactileIconBadge>
                    <span className="rounded-full bg-[#F5D5BE] dark:bg-[#3B2118] px-2 py-0.5 text-[10px] font-black tabular-nums text-[#9A3412] dark:text-[#FCD5C5]">
                      {expensePct}%
                    </span>
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                      Pengeluaran
                    </span>
                    <p className="mt-0.5 text-[clamp(0.85rem,3.9vw,1.25rem)] font-black text-[#18181B] dark:text-white tabular-nums whitespace-nowrap tracking-tight leading-tight">
                      {formatMoney(stats.expense, false)}
                    </p>
                  </div>

                  {/* SavOr Progress Bar with 2px Ink Divider */}
                  <div className="flex items-center gap-1 w-full h-2.5" aria-hidden="true">
                    {expensePct > 0 && (
                      <div
                        className="h-full rounded-full bg-[#E85024] transition-[width] duration-500"
                        style={{ width: `${expensePct}%` }}
                      />
                    )}
                    <div className="w-[2px] h-full rounded-full bg-[#1A1A1A] dark:bg-[#F5F3EE] shrink-0" />
                    <div className="h-full flex-1 rounded-full bg-black/[0.06] dark:bg-white/10" />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Bottom Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-black/[0.04] dark:border-white/[0.06] text-xs">
            <div className="flex items-center gap-1.5 text-stone-600 dark:text-slate-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Runway: <strong className="font-bold text-stone-900 dark:text-white">{stats.runwayMonths > 0 ? `${stats.runwayMonths} Bulan` : "Aman"}</strong></span>
            </div>
            <Link
              href="/dashboard/budget"
              className="text-[#E85024] font-bold text-xs flex items-center gap-0.5 hover:underline active:scale-95 transition-transform"
            >
              <span>Target Anggaran</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════
            4. BENTO CARD: ARUS KAS KUMULATIF (SAVOr EDITORIAL INTERACTIVE CHART)
           ══════════════════════════════════════════════════════════ */}
        {(() => {
          const activePoint =
            (selectedChartDay !== null
              ? sparklineData.points.find((p) => p.day === selectedChartDay)
              : null) ?? sparklineData.peakPoint;
          const isWarmCoral = chartMode === "flow" || stats.net < 0;
          const strokeHex = isWarmCoral ? "#E85024" : "#5BB82A";
          const fillTopHex = isWarmCoral ? "#FF7A45" : "#8CE644";
          const fillMidHex = isWarmCoral ? "#F5D5BE" : "#D8F5A2";
          const dotAccentHex = isWarmCoral ? "#E85024" : "#8CE644";

          return (
            <section className="rounded-[28px] bg-[var(--surface-card)] p-4 sm:p-6 border border-[var(--card-border)] shadow-xs flex flex-col gap-3.5 transition-colors relative overflow-hidden">
              {/* Header Bar: Full Unclipped Title + Compact SavOr Dark-Pill Switcher */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-[var(--foreground)] tracking-tight leading-snug">
                    Arus Kas Kumulatif
                  </h3>
                  <p className="text-[11px] text-[var(--muted-foreground)] font-medium mt-0.5 truncate">
                    {chartMode === "net" ? "Saldo bersih harian" : "Volume harian"} · {MONTHS[currentMonth]?.label?.slice(0, 3)} {currentYear}
                  </p>
                </div>

                {/* Compact Dark-Active Switcher Pill */}
                <div className="bg-[var(--surface-inset)] p-0.5 sm:p-1 rounded-full border border-[var(--card-border)] flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setChartMode("net");
                      setSelectedChartDay(null);
                    }}
                    className={cn(
                      "px-2.5 sm:px-3 py-1 rounded-full text-[10.5px] sm:text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap",
                      chartMode === "net"
                        ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    )}
                  >
                    Net
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChartMode("flow");
                      setSelectedChartDay(null);
                    }}
                    className={cn(
                      "px-2.5 sm:px-3 py-1 rounded-full text-[10.5px] sm:text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap",
                      chartMode === "flow"
                        ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                        : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                    )}
                  >
                    Volume
                  </button>
                </div>
              </div>

              {/* Warm Editorial Inset Chart Canvas */}
              <div className="w-full relative rounded-[22px] bg-[var(--surface-inset)] border border-[var(--card-border)] pt-9 pb-3 px-3 sm:px-4">
                {/* Interactive Floating SavOr Pill Tooltip */}
                {hasLiveTransactions && (
                  <div
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2 bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] text-[10.5px] font-bold px-3 py-1 rounded-full shadow-sm flex items-center gap-1.5 pointer-events-none select-none whitespace-nowrap tabular-nums transition-all duration-200"
                    style={{
                      left: `${Math.max(24, Math.min(76, (activePoint.x / 500) * 100))}%`,
                      top: "20px",
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: dotAccentHex }}
                    />
                    <span>
                      {activePoint.day} {MONTHS[currentMonth]?.label?.slice(0, 3)} · {isPrivacyMode ? "*****" : `${activePoint.val >= 0 ? "+" : "−"}${formatMoney(Math.abs(activePoint.val), true)}`}
                    </span>
                  </div>
                )}

                {/* Chart Plot Box (SVG curve + perfectly round HTML overlay dot) */}
                <div className="relative w-full h-32 sm:h-36">
                  <svg
                    viewBox="0 0 500 130"
                    preserveAspectRatio="none"
                    className="w-full h-full block"
                  >
                    <defs>
                      <linearGradient id="savorChartAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={fillTopHex} stopOpacity="0.42" />
                        <stop offset="68%" stopColor={fillMidHex} stopOpacity="0.18" />
                        <stop offset="100%" stopColor={fillMidHex} stopOpacity="0.0" />
                      </linearGradient>
                      <pattern
                        id="savorEditorialStripes"
                        width="10"
                        height="10"
                        patternUnits="userSpaceOnUse"
                        patternTransform="rotate(35)"
                      >
                        <line
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="10"
                          stroke={strokeHex}
                          strokeWidth="1.2"
                          strokeOpacity="0.12"
                        />
                      </pattern>
                    </defs>

                    {/* Soft vertical guide rails at sampled days */}
                    {sparklineData.points.map((pt) => (
                      <line
                        key={pt.day}
                        x1={pt.x}
                        x2={pt.x}
                        y1={8}
                        y2={120}
                        stroke="currentColor"
                        className="text-black/[0.05] dark:text-white/[0.06]"
                        strokeWidth="1"
                        strokeDasharray="3 4"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}

                    {/* Layered gradient + subtle editorial stripe fill */}
                    {sparklineData.area && (
                      <>
                        <path d={sparklineData.area} fill="url(#savorChartAreaGrad)" />
                        <path d={sparklineData.area} fill="url(#savorEditorialStripes)" />
                      </>
                    )}

                    {/* Subtle Ground Baseline */}
                    <line
                      x1="25"
                      x2="475"
                      y1="120"
                      y2="120"
                      stroke="currentColor"
                      className="text-black/15 dark:text-white/15"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />

                    {/* Active point vertical drop indicator */}
                    {hasLiveTransactions && (
                      <line
                        x1={activePoint.x}
                        y1={activePoint.y}
                        x2={activePoint.x}
                        y2={120}
                        stroke="currentColor"
                        className="text-[#18181B]/55 dark:text-[#F5F3EE]/55"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}

                    {/* Uniform-thickness SavOr trend curve */}
                    {sparklineData.path && (
                      <path
                        d={sparklineData.path}
                        fill="none"
                        stroke={strokeHex}
                        strokeWidth="2.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </svg>

                  {/* Perfectly round HTML Golden Coin Marker (never distorts on any viewport) */}
                  {hasLiveTransactions && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#FAD170] border-2 border-[#18181B] ring-4 ring-[#FAD170]/35 shadow-xs transition-all duration-200"
                      style={{
                        left: `${(activePoint.x / 500) * 100}%`,
                        top: `${(activePoint.y / 130) * 100}%`,
                      }}
                    />
                  )}

                  {/* Invisible full-height tap columns for effortless day scrubbing */}
                  {hasLiveTransactions && (
                    <div className="absolute inset-0 z-10 grid grid-cols-7">
                      {sparklineData.points.map((pt) => (
                        <button
                          key={pt.day}
                          type="button"
                          aria-label={`Lihat tanggal ${pt.day}`}
                          onClick={() => setSelectedChartDay(pt.day)}
                          onMouseEnter={() => setSelectedChartDay(pt.day)}
                          className="h-full w-full cursor-pointer bg-transparent focus-visible:outline-none"
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Interactive Clickable X-Axis Day Pills */}
                <div className="flex items-center justify-between px-0.5 mt-1.5 tabular-nums">
                  {sparklineData.points.map((p) => {
                    const isSelected = hasLiveTransactions && p.day === activePoint.day;
                    return (
                      <button
                        key={p.day}
                        type="button"
                        onClick={() => setSelectedChartDay(p.day)}
                        className={cn(
                          "px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer",
                          isSelected
                            ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs scale-105"
                            : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                        )}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compact Footer Metric Strip */}
              <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold text-[var(--muted-foreground)] block">
                    {selectedChartDay !== null
                      ? `Tanggal ${activePoint.day} ${MONTHS[currentMonth]?.label?.slice(0, 3)}`
                      : `Puncak ${hasLiveTransactions ? `${activePoint.day} ${MONTHS[currentMonth]?.label?.slice(0, 3)}` : "Bulan Ini"}`}
                  </span>
                  <span className="text-xs sm:text-sm font-black text-[var(--foreground)] tabular-nums">
                    {hasLiveTransactions
                      ? isPrivacyMode
                        ? "*****"
                        : `${activePoint.val >= 0 ? "+" : "−"}${formatMoney(Math.abs(activePoint.val), false)}`
                      : "Rp 0"}
                  </span>
                </div>

                <span
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold",
                    chartMode === "flow"
                      ? "bg-[#DCE2FA] dark:bg-[#1E2442] text-[#3730A3] dark:text-[#DCE2FA]"
                      : stats.net >= 0
                        ? "bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2]"
                        : "bg-[#F5D5BE] dark:bg-[#3B2118] text-[#9A3412] dark:text-[#FCD5C5]"
                  )}
                >
                  {chartMode === "flow" ? "Volume Harian" : stats.net >= 0 ? "Tren Positif" : "Perlu Kontrol"}
                </span>
              </div>
            </section>
          );
        })()}

        {/* ══════════════════════════════════════════════════════════
            5. BENTO CARD: LAJU BAKAR HARIAN (REAL BURN RATE & CATEGORY SPLIT)
           ══════════════════════════════════════════════════════════ */}
        <section className="bg-surface-muted/30 dark:bg-slate-800/40 rounded-3xl p-5 sm:p-6 border border-stone-200/60 dark:border-slate-700/60 shadow-xs flex flex-col gap-3.5 transition-all">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-400">
              Laju Bakar Harian
            </h3>
            <div className={cn(
              "font-extrabold text-xs px-2.5 py-1 rounded-full shadow-2xs",
              stats.net >= 0
                ? "bg-[#FEF08A]/70 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200"
                : "bg-[#FFE2D9] dark:bg-rose-950/60 text-rose-900 dark:text-rose-200"
            )}>
              {stats.net >= 0 ? `Surplus ${formatMoney(stats.net, true)}` : `Defisit ${formatMoney(Math.abs(stats.net), true)}`}
            </div>
          </div>

          {/* Metrik Utama */}
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-black text-[#18181B] dark:text-white tracking-tight tabular-nums">
                {formatMoney(stats.burnRateDaily, true)}
              </span>
              <span className="text-xs text-stone-400 dark:text-slate-400 font-semibold">
                /hari rata-rata
              </span>
            </div>
            <span className="text-xs sm:text-sm font-bold text-stone-700 dark:text-slate-300 tabular-nums">
              {formatMoney(stats.burnRateTotal, true)} / {formatMoney(stats.burnRateBudget, true)}
            </span>
          </div>

          {/* Multi-Color Dynamic Category Progress Bar */}
          <div className="w-full h-3 rounded-full overflow-hidden flex gap-0.5 bg-stone-100 dark:bg-slate-800 p-0.5">
            {categorySpending.items.length > 0 ? (
              categorySpending.items.map((cat, idx) => (
                <div
                  key={cat.slug}
                  className={cn("h-full transition-all", idx === 0 && "rounded-l-full", idx === categorySpending.items.length - 1 && "rounded-r-full")}
                  style={{
                    width: `${Math.max(cat.percentage, 4)}%`,
                    backgroundColor: cat.color || "#E85024",
                  }}
                  title={`${cat.name}: ${cat.percentage}% (${formatCurrency(cat.amount, true)})`}
                />
              ))
            ) : (
              <div className="h-full w-full rounded-full bg-stone-200 dark:bg-slate-700" title="Belum ada pengeluaran" />
            )}
          </div>

          {/* Dynamic Legend Kategori */}
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-stone-600 dark:text-slate-300 pt-1">
            {categorySpending.items.length > 0 ? (
              categorySpending.items.slice(0, 4).map((cat) => (
                <div key={cat.slug} className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color || "#E85024" }}
                  />
                  <span className="truncate">
                    {cat.name}: <strong>{cat.percentage}%</strong>
                  </span>
                </div>
              ))
            ) : (
              <div className="col-span-2 text-stone-400 text-xs text-center py-1 font-medium">
                Belum ada pengeluaran yang tercatat pada bulan ini
              </div>
            )}
          </div>
        </section>

        </div>

        {/* ══════════════════════════════════════════════════════════
            6. SEARCH & FILTER TRANSAKSI (DYNAMIC CATEGORIES)
           ══════════════════════════════════════════════════════════ */}
        <div className="flex min-w-0 flex-col gap-5 sm:gap-6 lg:col-span-7">
        <section className="flex flex-col gap-2 pt-1">
          {/* Search Input with Integrated Filter Button */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Cari transaksi..."
                value={search}
                onChange={(e) => handleFilterChange(setSearch, e.target.value)}
                className="w-full h-11 pl-11 pr-4 rounded-full bg-surface-muted/60 dark:bg-slate-800/80 border border-stone-200/60 dark:border-slate-700/60 text-xs sm:text-sm font-medium text-[#18181B] dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#E85024]/40 transition-all"
              />
            </div>

            {/* Filter Lanjutan Trigger */}
            <button
              type="button"
              onClick={() => setIsFilterDrawerOpen(true)}
              className={cn(
                "h-11 px-3.5 sm:px-4 rounded-full bg-surface-muted/60 dark:bg-slate-800/80 border border-stone-200/60 dark:border-slate-700/60 shadow-2xs flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-200 hover:bg-surface-muted dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shrink-0",
                hasActiveFilters && "border-[#E85024] bg-orange-50/60 dark:bg-orange-950/30 text-[#E85024]"
              )}
              title="Filter Lanjutan"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#E85024]" />
              <span className="hidden xs:inline">Filter</span>
              {hasActiveFilters && <span className="w-1.5 h-1.5 rounded-full bg-[#E85024]" />}
            </button>
          </div>

          {/* Quick Bank Account Filter Strip */}
          {bankAccounts.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 -mx-1 px-1 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent_100%)]">
              <button
                type="button"
                onClick={() => handleFilterChange(setBankFilter, "all")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border",
                  bankFilter === "all"
                    ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] border-[var(--brand-dark)] shadow-2xs"
                    : "bg-[var(--surface-inset)] text-[var(--text-secondary)] border-[var(--card-border)] hover:text-[var(--foreground)]"
                )}
              >
                <Wallet className="w-3 h-3" />
                <span>Semua Rekening</span>
              </button>
              {bankAccounts.map((acc) => {
                const isSelected = bankFilter === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleFilterChange(setBankFilter, isSelected ? "all" : acc.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border",
                      isSelected
                        ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] border-[var(--brand-dark)] shadow-2xs"
                        : "bg-[var(--surface-inset)] text-[var(--text-secondary)] border-[var(--card-border)] hover:text-[var(--foreground)]"
                    )}
                  >
                    <CreditCard className="w-3 h-3 opacity-75" />
                    <span>{acc.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Filter Pills: Types & Dynamic Categories with Real Animated Emojis */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1 -mx-1 px-1 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent_100%)]">
            {[
              { id: "all" as const, label: "Semua" },
              { id: "income" as const, label: "Masuk" },
              { id: "expense" as const, label: "Keluar" },
              { id: "transfer" as const, label: "Transfer" },
            ].map((t) => {
              const isActive = typeFilter === t.id && categoryFilter === "all";
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTypeFilter(t.id);
                    setCategoryFilter("all");
                    setPage(1);
                  }}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-150 cursor-pointer shrink-0",
                    isActive
                      ? "bg-[#1A1A1A] text-white dark:bg-white dark:text-stone-900 shadow-xs"
                      : "bg-surface-muted/60 dark:bg-slate-800/80 text-stone-600 dark:text-slate-300 border border-stone-200/60 dark:border-slate-700/60 hover:bg-surface-muted dark:hover:bg-slate-800"
                  )}
                >
                  {t.label}
                </button>
              );
            })}

            <div className="h-4 w-[1px] bg-stone-200 dark:bg-slate-700 shrink-0 mx-0.5" />

            {/* User Real Categories */}
            {availableCategories.expense.slice(0, 8).map((cat) => {
              const isSelected = categoryFilter === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => handleFilterChange(setCategoryFilter, isSelected ? "all" : cat.slug)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-150 cursor-pointer shrink-0 border border-stone-200/60 dark:border-slate-700/60",
                    isSelected
                      ? "bg-[#1A1A1A] text-white dark:bg-white dark:text-stone-900 shadow-xs ring-2 ring-[#E85024]"
                      : "bg-surface-muted/60 dark:bg-slate-800/80 text-stone-600 dark:text-slate-300 hover:bg-surface-muted dark:hover:bg-slate-800"
                  )}
                >
                  <span className="w-4 h-4 rounded-full flex items-center justify-center text-[11px]">
                    <AnimatedEmoji emoji={cat.emoji} size={13} />
                  </span>
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════
            7. GROUPED TRANSACTION LIST (REAL DATA & REAL CATEGORY ICONS)
           ══════════════════════════════════════════════════════════ */}
        <section className="flex flex-col gap-3.5 pt-1">
          {groupedDisplayTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-5 gap-3 bg-[var(--surface-inset)] border border-[var(--card-border)] rounded-[28px] text-center">
              <SavOrIllustration variant="empty-transactions" size="md" />
              <div className="max-w-xs">
                <p className="font-bold text-sm text-[var(--foreground)]">
                  {hasActiveFilters ? "Tidak Ada Transaksi Ditemukan" : "Belum Ada Transaksi"}
                </p>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  {hasActiveFilters
                    ? "Ubah kata kunci atau reset filter Anda untuk melihat catatan lain."
                    : `Belum ada catatan pada bulan ${MONTHS[currentMonth]?.label} ${currentYear}. Mulai catat transaksi pertama Anda sekarang.`}
                </p>
              </div>
              <div className="flex items-center gap-2 mt-2">
                {hasActiveFilters ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetAllFilters}
                    className="rounded-full text-xs font-bold text-[#E85024] border-[#E85024]/40 cursor-pointer"
                  >
                    Reset Filter
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setIsAddOpen(true)}
                    className="rounded-full bg-[#E85024] hover:bg-[#d44319] text-white text-xs font-bold shadow-md cursor-pointer gap-1.5"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Catat Transaksi</span>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            groupedDisplayTransactions.map((group, groupIdx) => (
              <div key={groupIdx} className="flex flex-col gap-1.5">
                {/* Group Header Row */}
                <div className="flex items-center justify-between text-xs px-1.5 py-0.5">
                  <div className="flex items-center gap-1.5 font-bold text-stone-700 dark:text-slate-300">
                    <span
                    className={cn(
                      "w-1.5 h-1.5 rounded-full",
                      stats.net >= 0 ? "bg-emerald-500" : "bg-[#E85024]"
                    )}
                  />
                    <span>{group.groupLabel}</span>
                  </div>
                  <span className={cn(
                    "font-extrabold tabular-nums",
                    group.netAmount >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-stone-700 dark:text-slate-300"
                  )}>
                    Net: {isPrivacyMode ? "*****" : `${group.netAmount >= 0 ? "+" : ""}${formatMoney(group.netAmount, false)}`}
                  </span>
                </div>

                {/* Items Container Card */}
                <div className="bg-surface-muted/30 dark:bg-slate-800/40 rounded-[28px] sm:rounded-3xl p-2 border border-stone-200/60 dark:border-slate-700/60 shadow-xs divide-y divide-black/[0.04] dark:divide-white/[0.05]">
                  {group.items.map((item) => {
                    const isIncome = item.type === "income";
                    const isTransfer = item.type === "transfer";
                    const catMeta = availableCategories.bySlug[item.category] || {
                      name: isTransfer ? "Transfer" : item.category,
                      emoji: isTransfer ? "🔄" : isIncome ? "💰" : "🏷️",
                      color: isTransfer ? "#6366f1" : isIncome ? "#10b981" : "#E85024",
                    };
                    const bankAccount = BANK_MAP[item.bank_account_id];

                    return (
                      <div
                        key={item.id}
                        onClick={() => setEditingTransaction(item)}
                        className={cn(
                          "p-3 sm:p-3.5 flex items-center justify-between gap-3 rounded-2xl hover:bg-white/80 dark:hover:bg-slate-800/80 transition-colors cursor-pointer select-none active:scale-[0.99] [content-visibility:auto] [contain-intrinsic-size:auto_68px]",
                          selectedIds.has(item.id) && "bg-orange-50/70 dark:bg-orange-950/30 ring-1 ring-[#E85024]"
                        )}
                      >
                        {/* Left: Checkbox + Category Animated Emoji Squircle + Info */}
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSelection(item.id);
                            }}
                            className="text-stone-400 hover:text-[#E85024] cursor-pointer p-0.5 transition-colors shrink-0"
                            aria-label="Pilih transaksi"
                          >
                            {selectedIds.has(item.id) ? (
                              <CheckSquare className="w-4 h-4 text-[#E85024]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>

                          {/* Category Icon Squircle using the exact category emoji & accent color */}
                          <TactileIconBadge size="md" variant={isIncome ? "lime" : isTransfer ? "blue" : "peach"}>
                            {isTransfer ? (
                              <ArrowRightLeft className="w-5 h-5 text-indigo-600 dark:text-indigo-400 stroke-[2.2]" />
                            ) : (
                              <AnimatedEmoji emoji={catMeta.emoji} size={20} />
                            )}
                          </TactileIconBadge>

                          {/* Info Teks */}
                          <div className="min-w-0 flex-1 pr-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-xs sm:text-sm font-bold text-[#18181B] dark:text-slate-100 line-clamp-2 leading-snug">
                                {item.name}
                              </h4>
                              {isTransfer && (
                                <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                  Transfer
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-stone-600 dark:text-slate-300 font-medium truncate mt-0.5">
                              {bankAccount?.name || "Dompet"} • {catMeta.name}
                              {item.notes ? ` • ${item.notes}` : ""}
                            </p>
                          </div>
                        </div>

                        {/* Right: Real Nominal & Category Subtext */}
                        <div className="text-right shrink-0">
                          <p
                            className={cn(
                              "text-xs sm:text-sm font-black tabular-nums tracking-tight",
                              isIncome
                                ? "text-emerald-700 dark:text-emerald-400"
                                : isTransfer
                                  ? "text-indigo-600 dark:text-indigo-400"
                                  : "text-[#18181B] dark:text-slate-100"
                            )}
                          >
                            {isIncome ? "+" : isTransfer ? "⇄ " : "−"}
                            {formatMoney(item.amount, false)}
                          </p>
                          <p className="text-[10px] text-stone-600 dark:text-slate-300 font-medium mt-0.5">
                            {catMeta.name}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>

        {/* ══════════════════════════════════════════════════════════
            8. REUSABLE PAGINATION
           ══════════════════════════════════════════════════════════ */}
        {filteredAndSorted.length > 0 && (
          <section className="pt-2 px-1">
            <AppPagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(newPage) => setPage(newPage)}
              totalItems={filteredAndSorted.length}
              pageSize={PAGE_SIZE}
              showSummary={true}
            />
          </section>
        )}

        </div>

      </m.div>

      {/* ── BULK ACTION BAR ── */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <m.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+5rem)] sm:bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] left-1/2 -translate-x-1/2 z-[60] bg-[#1A1A1A]/95 dark:bg-slate-900/95 backdrop-blur-md text-white border border-white/10 dark:border-slate-700 rounded-full px-5 py-3 flex items-center gap-4 shadow-2xl min-w-[320px]"
          >
            <div className="flex-1 flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E85024] text-white text-xs font-bold">
                {selectedIds.size}
              </span>
              <span className="text-xs font-bold text-white">Item Terpilih</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
                className="text-xs text-stone-400 hover:text-white rounded-full h-8 px-3 cursor-pointer"
              >
                Batal
              </Button>
              <Button
                size="sm"
                onClick={handleBulkDelete}
                disabled={isBulkDeleting}
                className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold gap-1.5 rounded-full h-8 px-4 shadow-sm cursor-pointer"
              >
                {isBulkDeleting ? (
                  <span className="block h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Hapus
              </Button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Mobile filter sheet uses the shared dialog for focus and dismissal behavior. */}
      <Dialog open={isFilterDrawerOpen} onOpenChange={setIsFilterDrawerOpen}>
        <DialogContent
          hideClose
          showHandle
          className="mx-auto flex h-[92svh] max-h-[92svh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] border border-black/[0.04] bg-white p-0 text-[#18181B] shadow-2xl dark:border-white/[0.06] dark:bg-[#1C1E23] dark:text-slate-100 sm:h-[88vh] sm:max-h-[88vh] sm:rounded-[36px]"
        >
          <div className="shrink-0 border-b border-black/[0.04] px-5 pt-4 pb-4 dark:border-white/[0.06] sm:px-6 sm:pt-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <TactileIconBadge size="md" variant="peach">
                  <SlidersHorizontal className="h-4 w-4" />
                </TactileIconBadge>
                <div className="min-w-0">
                  <DialogTitle className="text-base font-bold tracking-tight text-[#18181B] dark:text-slate-100 sm:text-lg">
                    Filter Transaksi
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                    Saring jenis, rekening & kategori
                  </DialogDescription>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(false)}
                aria-label="Tutup filter"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-surface-muted text-stone-600 transition-colors hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-4 pb-2 sm:px-6">
              {/* Tipe Transaksi */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Tipe Transaksi</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: "all", label: "Semua" },
                    { id: "income", label: "Masuk" },
                    { id: "expense", label: "Keluar" },
                    { id: "transfer", label: "Transfer" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleFilterChange(setTypeFilter, t.id)}
                      className={cn(
                        "py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                        typeFilter === t.id
                          ? "bg-[#1A1A1A] text-white dark:bg-white dark:text-stone-900 shadow-xs"
                          : "bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300"
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rekening / Dompet */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Rekening Bank / Dompet</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleFilterChange(setBankFilter, "all")}
                    className={cn(
                      "p-2.5 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer border",
                      bankFilter === "all"
                        ? "border-[#1A1A1A] bg-[#1A1A1A] text-white dark:border-white dark:bg-white dark:text-[#1A1A1A]"
                        : "border-black/[0.04] bg-surface-muted/70 text-stone-700 hover:bg-surface-muted dark:border-white/[0.06] dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
                    )}
                  >
                    Semua Rekening
                  </button>
                  {bankAccounts.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleFilterChange(setBankFilter, b.id)}
                      className={cn(
                        "p-2.5 rounded-2xl text-xs font-bold text-left transition-all cursor-pointer border flex items-center gap-2",
                        bankFilter === b.id
                          ? "border-[#1A1A1A] bg-[#1A1A1A] text-white dark:border-white dark:bg-white dark:text-[#1A1A1A]"
                          : "border-black/[0.04] bg-surface-muted/70 text-stone-700 hover:bg-surface-muted dark:border-white/[0.06] dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
                      )}
                    >
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{b.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Kategori Transaksi */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Kategori</p>
                <div className="grid grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => handleFilterChange(setCategoryFilter, "all")}
                    className={cn(
                      "py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer border text-center",
                      categoryFilter === "all"
                        ? "border-[#1A1A1A] bg-[#1A1A1A] text-white dark:border-white dark:bg-white dark:text-[#1A1A1A]"
                        : "border-black/[0.04] bg-surface-muted/70 text-stone-700 hover:bg-surface-muted dark:border-white/[0.06] dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
                    )}
                  >
                    Semua
                  </button>
                  {[...availableCategories.expense, ...availableCategories.income].map((c) => (
                    <button
                      key={`${c.type}-${c.slug}`}
                      type="button"
                      onClick={() => handleFilterChange(setCategoryFilter, c.slug)}
                      className={cn(
                        "py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 justify-center",
                        categoryFilter === c.slug
                          ? "border-[#1A1A1A] bg-[#1A1A1A] text-white dark:border-white dark:bg-white dark:text-[#1A1A1A]"
                          : "border-black/[0.04] bg-surface-muted/70 text-stone-700 hover:bg-surface-muted dark:border-white/[0.06] dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
                      )}
                    >
                      <AnimatedEmoji emoji={c.emoji} size={14} />
                      <span className="truncate">{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Urutkan */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Urutkan Berdasarkan</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: "date_desc", label: "Terbaru" },
                    { id: "date_asc", label: "Terlama" },
                    { id: "amount_desc", label: "Nominal Terbesar" },
                    { id: "amount_asc", label: "Nominal Terkecil" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleFilterChange(setSortBy, s.id)}
                      className={cn(
                        "py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                        sortBy === s.id
                          ? "bg-[#1A1A1A] text-white dark:bg-white dark:text-stone-900 shadow-xs"
                          : "bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300"
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

          </div>

          <div className="shrink-0 border-t border-black/[0.04] bg-white px-5 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] dark:border-white/[0.06] dark:bg-[#1C1E23] sm:rounded-b-[36px] sm:px-6 sm:pb-5">
              <div className="flex flex-col gap-2.5">
                <Button
                  type="button"
                  onClick={() => setIsFilterDrawerOpen(false)}
                  className="w-full bg-[#E85024] hover:bg-[#d44319] text-white font-bold py-3.5 rounded-full text-xs shadow-md active:scale-95 transition-all cursor-pointer h-12"
                >
                  Terapkan Filter
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={resetAllFilters}
                  className="w-full bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 font-bold py-3 rounded-full text-xs transition-all cursor-pointer h-11"
                >
                  Reset Filter
                </Button>
              </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── EDIT TRANSACTION MODAL ── */}
      {editingTransaction && (
        <EditTransactionDialog
          open={editingTransaction !== null}
          onOpenChange={(open) => {
            if (!open) setEditingTransaction(null);
          }}
          transaction={editingTransaction}
          bankAccounts={bankAccounts}
          availableCategories={availableCategories}
          onDelete={handleDelete}
        />
      )}

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deletingId && !isBulkDeleting) setDeleteTarget(null);
        }}
      >
        <DialogContent
          hideClose
          className="p-0 overflow-hidden rounded-t-[30px] sm:rounded-[30px] bg-white dark:bg-slate-900 border border-black/[0.05] dark:border-slate-800"
        >
          <div className="p-6 sm:p-7">
            <div className="flex items-start gap-3.5 pr-7">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="pt-0.5">
                <DialogTitle className="text-lg font-bold tracking-tight text-[#18181B] dark:text-slate-100">
                  Hapus transaksi?
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm leading-relaxed text-stone-500 dark:text-slate-400">
                  {deleteTarget?.type === "bulk"
                    ? `${deleteTarget.ids.length} transaksi yang dipilih akan dihapus. Tindakan ini tidak dapat dibatalkan.`
                    : "Transaksi ini akan dihapus dan saldo rekening akan diperbarui. Tindakan ini tidak dapat dibatalkan."}
                </DialogDescription>
              </div>
            </div>

            <div className="mt-7 flex gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={Boolean(deletingId) || isBulkDeleting}
                className="h-11 flex-1 rounded-full bg-stone-100 font-bold text-stone-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={confirmDelete}
                disabled={Boolean(deletingId) || isBulkDeleting}
                className="h-11 flex-1 rounded-full bg-rose-600 font-bold hover:bg-rose-500"
              >
                {deletingId || isBulkDeleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {deletingId || isBulkDeleting ? "Menghapus…" : "Ya, hapus"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {isImportOpen && (
        <ImportCsvDialog
          open={isImportOpen}
          onOpenChange={setIsImportOpen}
          bankAccounts={bankAccounts}
          existingTransactions={initialTransactions}
        />
      )}

      <AnimatePresence>
        {deleteFeedback && (
          <m.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, x: "-50%", y: -12, scale: 0.96 }}
            animate={{ opacity: 1, x: "-50%", y: 0, scale: 1 }}
            exit={{ opacity: 0, x: "-50%", y: -8, scale: 0.98 }}
            className={cn(
              "fixed left-1/2 top-[max(1rem,env(safe-area-inset-top,0px))] z-[100] flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl",
              "w-[calc(100%-2rem)] max-w-sm",
              deleteFeedback.type === "success"
                ? "border-emerald-200 bg-white/95 text-[#18181B] dark:border-emerald-900 dark:bg-slate-900/95 dark:text-slate-100"
                : "border-rose-200 bg-white/95 text-[#18181B] dark:border-rose-900 dark:bg-slate-900/95 dark:text-slate-100"
            )}
          >
            <span className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
              deleteFeedback.type === "success"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
            )}>
              {deleteFeedback.type === "success" ? <CircleCheck className="h-5 w-5" /> : <X className="h-5 w-5" />}
            </span>
            <span className="text-sm font-semibold">{deleteFeedback.message}</span>
          </m.div>
        )}
      </AnimatePresence>

      {/* ── ADD TRANSACTION MODAL ── */}
      {isAddOpen && (
        <TransactionDialog
          open={isAddOpen}
          onOpenChange={setIsAddOpen}
          bankAccounts={bankAccounts}
          availableCategories={availableCategories}
        />
      )}
    </div>
  );
}
