"use server";

import {
  getAuthenticatedUserId,
  applyAccountDelta,
  revalidateFinancePages,
} from "./_shared";

export type DebtReceivableType = "receivable" | "debt";

export interface CreateDebtReceivableInput {
  type: DebtReceivableType;
  title: string;
  people: Array<{
    personName: string;
    amount: number;
  }>;
  totalBillAmount?: number | null;
  dueDate?: string | null;
  notes?: string | null;
}

export async function addDebtReceivable(values: CreateDebtReceivableInput) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  const cleanTitle = values.title.trim();
  if (!cleanTitle) {
    return { success: false, error: "Judul keperluan wajib diisi." };
  }

  const validPeople = values.people
    .map((p) => ({
      personName: p.personName.trim(),
      amount: Math.round(Number(p.amount)),
    }))
    .filter((p) => p.personName.length > 0 && Number.isFinite(p.amount) && p.amount > 0);

  if (validPeople.length === 0) {
    return { success: false, error: "Masukkan minimal 1 nama dan nominal lebih dari Rp 0." };
  }

  const rows = validPeople.map((p) => ({
    id: crypto.randomUUID(),
    user_id: userId,
    type: values.type,
    person_name: p.personName,
    title: cleanTitle,
    total_bill_amount: values.totalBillAmount ?? null,
    amount: p.amount,
    paid_amount: 0,
    status: "open",
    due_date: values.dueDate || null,
    notes: values.notes?.trim() || null,
    settled_at: null,
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("debts_receivables")
    .insert(rows)
    .select();

  if (error) {
    if (error.message?.includes("debts_receivables")) {
      return {
        success: false,
        error:
          "Tabel debts_receivables belum dibuat di Supabase. Jalankan SQL di supabase/migrations/20261213_debts_receivables.sql terlebih dahulu.",
      };
    }
    return { success: false, error: error.message };
  }

  revalidateFinancePages();
  return { success: true, data };
}

export async function settleDebtReceivable(values: {
  id: string;
  payAmount?: number;
  bankAccountId?: string;
  recordTransaction: boolean;
}) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: item, error: fetchError } = await (supabase as any)
    .from("debts_receivables")
    .select("*")
    .eq("id", values.id)
    .eq("user_id", userId)
    .single();

  if (fetchError || !item) {
    return { success: false, error: fetchError?.message || "Catatan tidak ditemukan." };
  }

  const totalAmount = Number(item.amount) || 0;
  const currentPaid = Number(item.paid_amount) || 0;
  const remaining = Math.max(0, totalAmount - currentPaid);
  const payAmount = Math.min(
    remaining,
    Math.max(0, Math.round(Number(values.payAmount ?? remaining)))
  );

  if (payAmount <= 0) {
    return { success: false, error: "Nominal pelunasan harus lebih dari Rp 0." };
  }

  // 1. Optional auto-post transaction & balance sync
  if (values.recordTransaction) {
    if (!values.bankAccountId) {
      return { success: false, error: "Pilih rekening terlebih dahulu." };
    }

    const isReceivable = item.type === "receivable";
    const txType = isReceivable ? "income" : "expense";
    const txCategory = isReceivable ? "other" : "bills";
    const txName = isReceivable
      ? `Pelunasan ${item.person_name}: ${item.title}`
      : `Bayar Utang ${item.person_name}: ${item.title}`;
    const today = new Date().toISOString().split("T")[0];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: txError } = await (supabase as any)
      .from("transactions")
      .insert({
        id: crypto.randomUUID(),
        user_id: userId,
        name: txName,
        amount: payAmount,
        type: txType,
        category: txCategory,
        date: today,
        notes: isReceivable ? "Pelunasan piutang / split bill" : "Pelunasan utang pribadi",
        bank_account_id: values.bankAccountId,
        transfer_account_id: null,
      });

    if (txError) {
      return { success: false, error: txError.message };
    }

    try {
      const delta = isReceivable ? payAmount : -payAmount;
      await applyAccountDelta(supabase, values.bankAccountId, delta);
    } catch (deltaErr) {
      return {
        success: false,
        error:
          deltaErr instanceof Error
            ? deltaErr.message
            : "Transaksi tercatat, tetapi gagal memperbarui saldo rekening.",
      };
    }
  }

  // 2. Update paid_amount & status
  const nextPaid = currentPaid + payAmount;
  const isSettled = nextPaid >= totalAmount;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: updateError } = await (supabase as any)
    .from("debts_receivables")
    .update({
      paid_amount: nextPaid,
      status: isSettled ? "settled" : "open",
      settled_at: isSettled ? new Date().toISOString() : null,
    })
    .eq("id", values.id)
    .eq("user_id", userId);

  if (updateError) {
    return { success: false, error: updateError.message };
  }

  revalidateFinancePages();
  return { success: true, isSettled };
}

export async function deleteDebtReceivable(id: string) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("debts_receivables")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateFinancePages();
  return { success: true };
}
