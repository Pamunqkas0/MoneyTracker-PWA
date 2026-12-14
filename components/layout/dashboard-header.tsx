"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { m, AnimatePresence } from "framer-motion";
import {
  Home,
  BarChart3,
  TrendingUp,
  TrendingDown,
  LayoutGrid,
  Bell,
  Plus,
  LogOut,
  User,
  Info,
  Wifi,
  WifiOff,
  Eye,
  EyeOff,
  AlertTriangle,
  Receipt,
  Users,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { usePrivacy } from "@/components/providers/privacy-provider";
import { signOutAction } from "@/lib/auth/actions";
import { daysUntil, cn } from "@/lib/utils";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import dynamic from "next/dynamic";
const TransactionDialog = dynamic(
  () =>
    import("@/components/features/transactions/transaction-dialog").then(
      (mod) => mod.TransactionDialog
    ),
  { ssr: false }
);
import type {
  BankAccountRow,
  BudgetItemRow,
  DebtReceivableRow,
  TransactionRow,
  UpcomingBillRow,
} from "@/lib/supabase/types";
import type { AvailableTransactionCategories } from "@/lib/supabase/queries";

interface SmartAlertItem {
  id: string;
  kind: "budget" | "bill" | "debt";
  severity: "danger" | "warning";
  title: string;
  subtitle: string;
  amount: number;
  href: string;
}

interface DashboardHeaderProps {
  username: string;
  bankAccounts: BankAccountRow[];
  availableCategories: AvailableTransactionCategories;
  recentNotifications?: TransactionRow[];
  budgetItems?: BudgetItemRow[];
  upcomingBills?: UpcomingBillRow[];
  debtsReceivables?: DebtReceivableRow[];
}

export function DashboardHeader({
  username,
  bankAccounts,
  availableCategories,
  recentNotifications = [],
  budgetItems = [],
  upcomingBills = [],
  debtsReceivables = [],
}: DashboardHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [defaultType, setDefaultType] = useState<"income" | "expense">("expense");
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState<"alerts" | "activity">("alerts");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { isPrivacyMode, togglePrivacyMode, formatMoney } = usePrivacy();

  const smartAlerts = useMemo<SmartAlertItem[]>(() => {
    const list: SmartAlertItem[] = [];

    // 1. Tagihan jatuh tempo <= 3 hari atau terlambat
    upcomingBills.forEach((bill) => {
      const diff = daysUntil(bill.due_date);
      if (diff <= 3) {
        list.push({
          id: `bill-${bill.id}`,
          kind: "bill",
          severity: diff <= 0 ? "danger" : "warning",
          title: bill.name,
          subtitle:
            diff < 0
              ? `Terlambat ${Math.abs(diff)} hari`
              : diff === 0
                ? "Jatuh tempo hari ini"
                : `Jatuh tempo ${diff} hari lagi`,
          amount: bill.amount,
          href: "/dashboard",
        });
      }
    });

    // 2. Budget kategori >= 80% atau terlampaui
    budgetItems.forEach((item) => {
      if (!item.limit || item.limit <= 0) return;
      const pct = Math.round((item.spent / item.limit) * 100);
      if (pct >= 80) {
        const catName = availableCategories.bySlug[item.category]?.name || item.category;
        list.push({
          id: `budget-${item.id}`,
          kind: "budget",
          severity: pct >= 100 ? "danger" : "warning",
          title: `Budget ${catName}`,
          subtitle: pct >= 100 ? `Melebihi batas (${pct}%)` : `Terpakai ${pct}% dari limit`,
          amount: item.spent,
          href: "/dashboard/budget",
        });
      }
    });

    // 3. Piutang / Utang aktif yang mendekati atau lewat tenggat
    debtsReceivables.forEach((item) => {
      if (item.status !== "open" || !item.due_date) return;
      const diff = daysUntil(item.due_date);
      if (diff <= 3) {
        const remaining = Math.max(0, Number(item.amount || 0) - Number(item.paid_amount || 0));
        if (remaining <= 0) return;
        const prefix = item.type === "receivable" ? "Piutang" : "Utang";
        list.push({
          id: `debt-${item.id}`,
          kind: "debt",
          severity: diff <= 0 ? "danger" : "warning",
          title: `${prefix} ${item.person_name}`,
          subtitle:
            diff < 0
              ? `Lewat tenggat ${Math.abs(diff)} hari`
              : diff === 0
                ? "Tenggat hari ini"
                : `Tenggat ${diff} hari lagi`,
          amount: remaining,
          href: "/dashboard",
        });
      }
    });

    return list.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "danger" ? -1 : 1));
  }, [upcomingBills, budgetItems, debtsReceivables, availableCategories.bySlug]);

  const urgentAlertCount = useMemo(
    () => smartAlerts.filter((a) => a.severity === "danger").length,
    [smartAlerts]
  );

  useEffect(() => {
    if (isNotifOpen) {
      setNotifTab(smartAlerts.length > 0 ? "alerts" : "activity");
    }
  }, [isNotifOpen, smartAlerts.length]);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
    setIsOnline(navigator.onLine);

    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    if (isNotifOpen || isProfileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isNotifOpen, isProfileOpen]);

  const openAddDialog = (type: "income" | "expense" = "expense") => {
    setDefaultType(type);
    setDialogOpen(true);
  };

  const navItems = [
    {
      label: "Home",
      href: "/dashboard",
      icon: Home,
      isActive: pathname === "/dashboard",
    },
    {
      label: "Transaksi",
      href: "/dashboard/transactions",
      icon: BarChart3,
      isActive: pathname.startsWith("/dashboard/transactions"),
    },
    {
      label: "Budget",
      href: "/dashboard/budget",
      icon: TrendingUp,
      isActive: pathname.startsWith("/dashboard/budget"),
    },
    {
      label: "Profil",
      href: "/dashboard/profile",
      icon: LayoutGrid,
      isActive: pathname.startsWith("/dashboard/profile"),
    },
  ];

  return (
    <>
      <header className="w-full flex items-center justify-between gap-3 sm:gap-6 py-1 select-none">
        {/* ═════════ 1. Logo & Brand (Sisi Kiri) ═════════ */}
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 group transition-transform active:scale-95 shrink-0"
        >
          {/* SavOr Piggy Icon */}
          <div className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-[#FF7A45] to-[#E85024] shadow-sm shadow-brand-orange/20 text-white transition-all group-hover:shadow-md group-hover:scale-105">
            {/* Piggy silhouette SVG with coin */}
            <svg
              className="w-5 h-5 sm:w-6 sm:h-6 fill-current"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Coin */}
              <circle cx="12" cy="4.5" r="2.5" fill="#FAD170" />
              <circle cx="12" cy="4.5" r="1.5" stroke="#1A1A1A" strokeWidth="0.6" fill="none" />
              {/* Pig body */}
              <path d="M19 10.5c-.2-1.5-1.2-2.8-2.6-3.4-.6-.2-1.2-.3-1.9-.3-.5 0-1 .1-1.5.3-.6-.8-1.5-1.3-2.5-1.5-.4-.1-.8-.1-1.2 0-2.1.4-3.8 2-4.2 4.1-.3.2-.6.5-.8.9l-1.3 2.1c-.2.3-.1.7.2.9.2.1.4.1.6 0l.9-.6c.1 1.2.6 2.3 1.5 3.1v2.5c0 .6.4 1 1 1h1.5c.6 0 1-.4 1-1v-1.2c.6.1 1.2.2 1.8.2.7 0 1.4-.1 2.1-.3v1.3c0 .6.4 1 1 1h1.5c.6 0 1-.4 1-1v-2.3c1.5-1.1 2.4-2.8 2.4-4.7 0-.7-.1-1.3-.4-1.9zm-9.5 2c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1z" />
            </svg>
          </div>

          {/* SavOr Typography */}
          <div className="flex items-center">
            <span className="text-lg sm:text-xl md:text-2xl font-black tracking-tight text-[#1A1A1A] dark:text-white">
              Sav<span className="text-brand-orange">O</span>r
            </span>
          </div>
        </Link>

        {/* ═════════ 2. Pill Navigation Menu (Bagian Tengah - Khusus Desktop) ═════════ */}
        <nav
          aria-label="Desktop Top Navigation"
          className="hidden lg:flex items-center gap-1 rounded-full bg-surface-muted/70 dark:bg-slate-800/80 p-1.5 border border-black/[0.04] dark:border-slate-700/60 backdrop-blur-sm shadow-xs"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isCurrentlyActive = item.isActive;

            return (
              <Link
                key={item.label}
                href={item.href}
                prefetch={true}
                onMouseEnter={() => router.prefetch(item.href)}
                onTouchStart={() => router.prefetch(item.href)}
                className={`relative flex items-center gap-2 py-1.5 px-4 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  isCurrentlyActive
                    ? "bg-[#1A1A1A] dark:bg-white text-white dark:text-slate-900 shadow-xs font-bold"
                    : "text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/10"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isCurrentlyActive ? "text-pastel-yellow dark:text-brand-orange" : "text-stone-500 dark:text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* ═════════ 2B. Mobile Greeting Center (Tablet/Wide Mobile Only) ═════════ */}
        <div className="hidden sm:flex lg:hidden items-center justify-center flex-1 min-w-0 px-2">
          <p className="text-xs sm:text-sm font-bold text-[#18181B] dark:text-slate-100 truncate">
            Hello, {username}
          </p>
        </div>

        {/* ═════════ 3. User Controls & Notifications (Sisi Kanan) ═════════ */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Quick Add Button (+) - Desktop Only */}
          <button
            onClick={() => openAddDialog("expense")}
            title="Tambah Transaksi Cepat"
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-slate-800 border border-stone-200/70 dark:border-slate-700 text-stone-700 dark:text-slate-200 shadow-xs hover:bg-stone-50 dark:hover:bg-slate-700 hover:text-brand-orange dark:hover:text-brand-orange hover:border-brand-orange/40 transition-all active:scale-95 cursor-pointer"
            aria-label="Tambah Transaksi"
          >
            <Plus className="h-4 w-4" />
          </button>

          {/* Info / Status Button - Desktop Only */}
          <div className="relative group hidden sm:block">
            <button
              title={isMounted && !isOnline ? "Status: Offline" : "Status: Online"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-slate-800 border border-stone-200/70 dark:border-slate-700 text-stone-600 dark:text-slate-300 shadow-xs hover:bg-stone-50 dark:hover:bg-slate-700 transition-all active:scale-95"
              aria-label="Status Jaringan"
            >
              {isMounted && !isOnline ? (
                <WifiOff className="h-4 w-4 text-rose-500" />
              ) : (
                <Info className="h-4 w-4 text-stone-600 dark:text-slate-300" />
              )}
            </button>
            <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center pointer-events-none z-50">
              <span className="text-[10px] whitespace-nowrap font-medium px-2 py-1 rounded-md bg-stone-900 dark:bg-slate-800 text-white shadow-md border border-black/10 dark:border-slate-700">
                {isMounted && !isOnline ? "Koneksi Offline" : "Sistem Normal & Online"}
              </span>
            </div>
          </div>

          {/* Privacy Mode Toggle (Hide/Show Balance) */}
          <button
            type="button"
            onClick={togglePrivacyMode}
            title={isPrivacyMode ? "Tampilkan saldo" : "Sembunyikan saldo"}
            aria-label={isPrivacyMode ? "Tampilkan saldo" : "Sembunyikan saldo"}
            aria-pressed={isPrivacyMode}
            className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border shadow-xs transition-all active:scale-95 cursor-pointer ${
              isPrivacyMode
                ? "bg-[var(--brand-dark)] border-[var(--brand-dark)] text-[var(--brand-dark-foreground)]"
                : "bg-[var(--surface-card)] border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--foreground)] hover:bg-[var(--surface-inset)]"
            }`}
          >
            {isPrivacyMode ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>

          {/* Notification Button & Dropdown (Smart Notification Center) */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setIsNotifOpen((prev) => !prev)}
              aria-label="Pusat Notifikasi"
              className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[var(--surface-card)] border border-[var(--card-border)] text-[var(--text-secondary)] shadow-xs hover:bg-[var(--surface-inset)] hover:text-[var(--foreground)] transition-all active:scale-95 cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {smartAlerts.length > 0 ? (
                <span
                  className={cn(
                    "absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-black text-white flex items-center justify-center ring-2 ring-[var(--surface-card)]",
                    urgentAlertCount > 0 ? "bg-[#E85024]" : "bg-amber-500"
                  )}
                >
                  {smartAlerts.length > 9 ? "9+" : smartAlerts.length}
                </span>
              ) : (
                recentNotifications.length > 0 && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#E85024] ring-2 ring-[var(--surface-card)]" />
                )
              )}
            </button>

            {/* Smart Notification Center Dropdown */}
            <AnimatePresence>
              {isNotifOpen && (
                <m.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="fixed left-4 right-4 top-[72px] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2.5 w-auto sm:w-[340px] origin-top sm:origin-top-right rounded-[28px] border border-[var(--card-border)] bg-[var(--surface-card)] p-4 shadow-2xl z-50"
                >
                  {/* Header + Segmented Pill Tabs */}
                  <div className="mb-3 flex flex-col gap-2.5 pb-3 border-b border-[var(--card-border)]">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-[var(--foreground)] tracking-tight">
                        Pusat Notifikasi
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] text-[var(--text-secondary)]">
                        {smartAlerts.length} Peringatan
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)]">
                      <button
                        type="button"
                        onClick={() => setNotifTab("alerts")}
                        className={cn(
                          "py-1.5 px-2.5 rounded-full text-[11px] font-bold transition-all cursor-pointer",
                          notifTab === "alerts"
                            ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                            : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
                        )}
                      >
                        Peringatan ({smartAlerts.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotifTab("activity")}
                        className={cn(
                          "py-1.5 px-2.5 rounded-full text-[11px] font-bold transition-all cursor-pointer",
                          notifTab === "activity"
                            ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] shadow-2xs"
                            : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
                        )}
                      >
                        Aktivitas ({recentNotifications.length})
                      </button>
                    </div>
                  </div>

                  {/* Body List */}
                  <div className="flex max-h-[320px] flex-col gap-2 overflow-y-auto pr-0.5 scrollbar-thin">
                    {notifTab === "alerts" ? (
                      smartAlerts.length === 0 ? (
                        <div className="py-7 px-3 rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] flex flex-col items-center justify-center gap-2 text-center">
                          <TactileIconBadge variant="lime" size="md" shape="circle">
                            <ShieldCheck className="h-5 w-5" />
                          </TactileIconBadge>
                          <p className="text-xs font-extrabold text-[var(--foreground)]">
                            Semua aman terkendali
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Tidak ada budget kritis, tagihan mendesak, atau tenggat lewat.
                          </p>
                        </div>
                      ) : (
                        smartAlerts.map((alert) => {
                          const isDanger = alert.severity === "danger";
                          return (
                            <Link
                              key={alert.id}
                              href={alert.href}
                              onClick={() => setIsNotifOpen(false)}
                              className={cn(
                                "group flex items-center gap-2.5 rounded-2xl border p-2.5 transition-all",
                                isDanger
                                  ? "bg-[#FFF1E8] dark:bg-[#3B2118]/50 border-[#F5D5BE] dark:border-orange-900/50 hover:brightness-95"
                                  : "bg-[#FFF8DC] dark:bg-[#3D2E0A]/45 border-[#F6CA65]/70 dark:border-amber-800/40 hover:brightness-95"
                              )}
                            >
                              <TactileIconBadge
                                variant={isDanger ? "coral" : "yellow"}
                                size="sm"
                                shape="squircle"
                              >
                                {alert.kind === "bill" ? (
                                  <Receipt className="h-3.5 w-3.5" />
                                ) : alert.kind === "debt" ? (
                                  <Users className="h-3.5 w-3.5" />
                                ) : (
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                )}
                              </TactileIconBadge>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-extrabold text-[var(--foreground)]">
                                  {alert.title}
                                </p>
                                <p
                                  className={cn(
                                    "text-[10.5px] font-bold mt-0.5 truncate",
                                    isDanger
                                      ? "text-[#C23B16] dark:text-[#FFA88C]"
                                      : "text-[#713F12] dark:text-[#FDE68A]"
                                  )}
                                >
                                  {alert.subtitle}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[11px] font-black text-[var(--foreground)] tabular-nums whitespace-nowrap">
                                  {formatMoney(alert.amount, true)}
                                </span>
                                <ChevronRight className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                              </div>
                            </Link>
                          );
                        })
                      )
                    ) : recentNotifications.length === 0 ? (
                      <div className="py-8 flex flex-col items-center justify-center gap-2 text-center text-[var(--text-secondary)]">
                        <Bell className="h-7 w-7 opacity-30" />
                        <span className="text-xs font-semibold">Belum ada aktivitas 24 jam terakhir.</span>
                      </div>
                    ) : (
                      recentNotifications.map((notif) => {
                        const isIncome = notif.type === "income";
                        const Icon = isIncome ? TrendingUp : TrendingDown;
                        return (
                          <div
                            key={notif.id}
                            className="group flex items-start gap-2.5 rounded-2xl border border-[var(--card-border)] bg-[var(--surface-inset)] p-2.5 transition-all hover:bg-[var(--surface-muted)]"
                          >
                            <TactileIconBadge
                              variant={isIncome ? "lime" : "peach"}
                              size="sm"
                              shape="squircle"
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </TactileIconBadge>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-[var(--foreground)]">
                                {notif.name}
                              </p>
                              <div className="flex items-center justify-between gap-2 mt-0.5">
                                <span
                                  className={cn(
                                    "text-xs font-black tabular-nums whitespace-nowrap",
                                    isIncome
                                      ? "text-[#166534] dark:text-[#D8F5A2]"
                                      : "text-[var(--foreground)]"
                                  )}
                                >
                                  {isPrivacyMode
                                    ? "*****"
                                    : `${isIncome ? "+" : "-"}${formatMoney(notif.amount)}`}
                                </span>
                                <span className="text-[10px] text-[var(--text-secondary)] truncate">
                                  {formatDistanceToNow(new Date(notif.created_at), {
                                    addSuffix: true,
                                    locale: id,
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>

          {/* User Avatar with Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setIsProfileOpen((prev) => !prev)}
              aria-label="User profile menu"
              className="relative flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
            >
              <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-gradient-to-tr from-amber-200 via-emerald-300 to-teal-400 p-[2px] shadow-xs">
                <div className="h-full w-full rounded-full bg-[#1A1A1A] flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                  <span className="bg-gradient-to-br from-pastel-peach to-pastel-yellow text-stone-900 w-full h-full flex items-center justify-center font-black">
                    P
                  </span>
                </div>
              </div>
              {/* Online Indicator Dot */}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            </button>

            {/* Profile Dropdown Menu */}
            <AnimatePresence>
              {isProfileOpen && (
                <m.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute right-0 top-full mt-2.5 w-56 origin-top-right rounded-3xl border border-black/[0.06] dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-xl z-50"
                >
                  <div className="px-3 py-2.5 border-b border-stone-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-stone-900 dark:text-slate-100">Pamungkas</p>
                    <p className="text-[10px] text-stone-500 dark:text-slate-400 truncate">user@moneytracker.app</p>
                  </div>

                  <div className="py-1 flex flex-col gap-0.5">
                    <Link
                      href="/dashboard/profile"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-semibold text-stone-700 dark:text-slate-200 hover:bg-surface-muted dark:hover:bg-slate-800 hover:text-stone-900 dark:hover:text-white transition-colors"
                    >
                      <User className="h-3.5 w-3.5 text-stone-500 dark:text-slate-400" />
                      Profil & Pengaturan
                    </Link>
                    <Link
                      href="/dashboard/budget"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-semibold text-stone-700 dark:text-slate-200 hover:bg-surface-muted dark:hover:bg-slate-800 hover:text-stone-900 dark:hover:text-white transition-colors"
                    >
                      <TrendingUp className="h-3.5 w-3.5 text-stone-500 dark:text-slate-400" />
                      Target Anggaran
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-stone-100 dark:border-slate-800">
                    <form action={signOutAction}>
                      <button
                        type="submit"
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />
                        Keluar Akun
                      </button>
                    </form>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Modal Dialog Tambah Transaksi */}
      {dialogOpen && (
        <TransactionDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          defaultType={defaultType}
          bankAccounts={bankAccounts}
          availableCategories={availableCategories}
        />
      )}
    </>
  );
}
