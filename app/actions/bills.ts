"use server";

import { revalidatePath } from "next/cache";

import {
  getAuthenticatedUserId,
  applyAccountDelta,
  applyBudgetDelta,
  revalidateFinancePages,
} from "./_shared";

export type BillRepeatMode = "none" | "monthly" | "weekly";

function computeNextDueDate(currentDueDate: string, mode: "monthly" | "weekly"): string {
  const [yearStr, monthStr, dayStr] = currentDueDate.split("T")[0].split("-");
  const year = Number(yearStr);
  const month = Number(monthStr); // 1-12
  const day = Number(dayStr);

  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    const fallback = new Date();
    if (mode === "weekly") fallback.setDate(fallback.getDate() + 7);
    else fallback.setMonth(fallback.getMonth() + 1);
    return fallback.toISOString().split("T")[0];
  }

  if (mode === "weekly") {
    const d = new Date(Date.UTC(year, month - 1, day));
    d.setUTCDate(d.getUTCDate() + 7);
    return d.toISOString().split("T")[0];
  }

  // Monthly: advance month by 1 and clamp day to last day of target month (e.g., Jan 31 -> Feb 28)
  const targetMonthIndex = month; // 0-indexed next month
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = targetMonthIndex % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);

  const mm = String(normalizedMonth + 1).padStart(2, "0");
  const dd = String(clampedDay).padStart(2, "0");
  return `${targetYear}-${mm}-${dd}`;
}

export async function addUpcomingBill(values: {
  name: string;
  amount: number;
  due_date: string;
  category: string;
  emoji: string;
}) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("upcoming_bills")
    .insert({
      id: crypto.randomUUID(),
      user_id: userId,
      name: values.name,
      amount: values.amount,
      due_date: values.due_date,
      category: values.category,
      emoji: values.emoji,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/dashboard");
  return { success: true, data };
}

export async function updateUpcomingBill(id: string, values: {
  name: string;
  amount: number;
  due_date: string;
  category: string;
  emoji: string;
}) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("upcoming_bills")
    .update({
      name: values.name,
      amount: values.amount,
      due_date: values.due_date,
      category: values.category,
      emoji: values.emoji,
    })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/dashboard");
  return { success: true, data };
}

export async function deleteUpcomingBill(id: string) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("upcoming_bills")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/dashboard");
  return { success: true };
}

export async function payUpcomingBill(values: {
  billId: string;
  bankAccountId?: string;
  recordTransaction: boolean;
  repeatMode: BillRepeatMode;
  paidDate?: string;
}) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // 1. Fetch the target bill
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: bill, error: fetchError } = await (supabase as any)
    .from("upcoming_bills")
    .select("*")
    .eq("id", values.billId)
    .eq("user_id", userId)
    .single();

  if (fetchError || !bill) {
    return { success: false, error: fetchError?.message || "Tagihan tidak ditemukan." };
  }

  const paidDate = values.paidDate || new Date().toISOString().split("T")[0];

  // 2. Optionally record as expense transaction & deduct bank account balance + update budget
  if (values.recordTransaction) {
    if (!values.bankAccountId) {
      return { success: false, error: "Pilih rekening pembayaran terlebih dahulu." };
    }

    const categorySlug = bill.category || "bills";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: txError } = await (supabase as any)
      .from("transactions")
      .insert({
        id: crypto.randomUUID(),
        user_id: userId,
        name: bill.name,
        amount: Math.abs(Number(bill.amount)),
        type: "expense",
        category: categorySlug,
        date: paidDate,
        notes:
          values.repeatMode === "monthly"
            ? "Pembayaran tagihan rutin bulanan"
            : values.repeatMode === "weekly"
              ? "Pembayaran tagihan rutin mingguan"
              : "Pembayaran tagihan",
        bank_account_id: values.bankAccountId,
        transfer_account_id: null,
      });

    if (txError) {
      return { success: false, error: txError.message };
    }

    try {
      await applyAccountDelta(supabase, values.bankAccountId, -Math.abs(Number(bill.amount)));
      await applyBudgetDelta(supabase, categorySlug, Math.abs(Number(bill.amount)));
    } catch (updateError) {
      return {
        success: false,
        error:
          updateError instanceof Error
            ? updateError.message
            : "Transaksi tercatat, tetapi gagal memperbarui saldo rekening.",
      };
    }
  }

  // 3. Auto-repeat or remove completed bill
  let nextDueDate: string | null = null;

  if (values.repeatMode === "monthly" || values.repeatMode === "weekly") {
    nextDueDate = computeNextDueDate(bill.due_date, values.repeatMode);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: repeatError } = await (supabase as any)
      .from("upcoming_bills")
      .update({ due_date: nextDueDate })
      .eq("id", values.billId)
      .eq("user_id", userId);

    if (repeatError) {
      return { success: false, error: repeatError.message };
    }
  } else {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: deleteError } = await (supabase as any)
      .from("upcoming_bills")
      .delete()
      .eq("id", values.billId)
      .eq("user_id", userId);

    if (deleteError) {
      return { success: false, error: deleteError.message };
    }
  }

  revalidateFinancePages();
  return { success: true, nextDueDate };
}

// ── Telegram Actions ──────────────────────────────────────────────────────────
