"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/utils";

const SYNC_TABLES = [
  "transactions",
  "bank_accounts",
  "budget_items",
  "savings_goals",
  "upcoming_bills",
] as const;

const REALTIME_DEBOUNCE_MS = 300;
const REVALIDATE_THROTTLE_MS = 1500;
const TOAST_DURATION_MS = 3500;

interface SyncToast {
  title: string;
  subtitle?: string;
}

export function RealtimeSyncProvider({ userId }: { userId: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRefreshAtRef = useRef<number>(0);
  const [toast, setToast] = useState<SyncToast | null>(null);

  useEffect(() => {
    if (!userId) return;

    const triggerRefresh = (immediate: boolean) => {
      if (immediate) {
        const now = Date.now();
        if (now - lastRefreshAtRef.current < REVALIDATE_THROTTLE_MS) {
          return;
        }
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        lastRefreshAtRef.current = now;
        startTransition(() => {
          router.refresh();
        });
        return;
      }

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        lastRefreshAtRef.current = Date.now();
        startTransition(() => {
          router.refresh();
        });
      }, REALTIME_DEBOUNCE_MS);
    };

    const supabase = createClient();
    const channel = supabase.channel(`realtime-sync-${userId}`);

    for (const table of SYNC_TABLES) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          triggerRefresh(false);

          if (
            table === "transactions" &&
            payload.eventType === "INSERT" &&
            typeof document !== "undefined" &&
            document.visibilityState === "visible"
          ) {
            const row = payload.new as { name?: unknown; amount?: unknown } | null;
            const name =
              typeof row?.name === "string" && row.name.trim()
                ? row.name.trim()
                : "Transaksi baru";
            const numericAmount =
              typeof row?.amount === "number"
                ? row.amount
                : typeof row?.amount === "string"
                  ? Number(row.amount)
                  : Number.NaN;
            const subtitle = Number.isFinite(numericAmount)
              ? formatCurrency(numericAmount)
              : undefined;

            setToast({ title: `Tersinkron: ${name}`, subtitle });
            if (toastTimerRef.current) {
              clearTimeout(toastTimerRef.current);
            }
            toastTimerRef.current = setTimeout(() => {
              setToast(null);
              toastTimerRef.current = null;
            }, TOAST_DURATION_MS);
          }
        },
      );
    }

    channel.subscribe();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh(true);
      }
    };

    const handleFocusOrOnline = () => {
      triggerRefresh(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocusOrOnline);
    window.addEventListener("online", handleFocusOrOnline);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocusOrOnline);
      window.removeEventListener("online", handleFocusOrOnline);
      void supabase.removeChannel(channel);
    };
  }, [userId, router]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 right-4 lg:bottom-6 lg:right-6 z-50 flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-white/95 dark:bg-slate-900/95 px-4 py-3 shadow-lg backdrop-blur-md max-w-[calc(100vw-2rem)] sm:max-w-sm"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
          {toast.title}
        </p>
        {toast.subtitle && (
          <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            {toast.subtitle}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => setToast(null)}
        aria-label="Tutup notifikasi"
        className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
