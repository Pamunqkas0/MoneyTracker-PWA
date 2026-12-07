"use server";

import { applyBudgetDelta, getAuthenticatedUserId, revalidateFinancePages } from "./_shared";
import { formatCurrency } from "@/lib/utils";

type ReconciliationOptions = {
  recordAsTransaction?: boolean;
  reconciliationNote?: string;
  reconciliationCategory?: string;
};

export type ReconciliationSummary = {
  recorded: boolean;
  delta: number;
  type: "income" | "expense";
  amount: number;
  transactionName: string;
};

async function recordBalanceReconciliation(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  account: { id: string; name: string; balance: number },
  newBalance: number,
  options: ReconciliationOptions
): Promise<{ summary: ReconciliationSummary | null; error?: string }> {
  const delta = newBalance - Number(account.balance);
  if (delta === 0 || options.recordAsTransaction === false) {
    return { summary: null };
  }

  const type = delta < 0 ? "expense" : "income";
  const amount = Math.abs(delta);
  const transactionName =
    options.reconciliationNote?.trim() || `Penyesuaian Saldo (${account.name})`;
  const category = options.reconciliationCategory?.trim() || "other";
  const directionLabel = delta < 0 ? "selisih keluar" : "selisih masuk";
  const notes = `Rekonsiliasi saldo: ${formatCurrency(Number(account.balance))} -> ${formatCurrency(newBalance)} (${directionLabel})`;

  const { error: txError } = await supabase
    .from("transactions")
    .insert({
      id: crypto.randomUUID(),
      user_id: userId,
      name: transactionName,
      amount,
      type,
      category,
      date: new Date().toISOString().slice(0, 10),
      notes,
      bank_account_id: account.id,
      transfer_account_id: null,
    });

  if (txError) {
    return { summary: null, error: txError.message };
  }

  if (type === "expense") {
    try {
      await applyBudgetDelta(supabase, category, amount);
    } catch (budgetError) {
      return {
        summary: null,
        error: budgetError instanceof Error ? budgetError.message : "Gagal memperbarui anggaran.",
      };
    }
  }

  return {
    summary: {
      recorded: true,
      delta,
      type,
      amount,
      transactionName,
    },
  };
}

export async function addBankAccount(values: {
  name: string;
  bank_name: string;
  type: "bank" | "ewallet" | "cash";
  account_number?: string;
  balance: number;
  color: string;
  logo: string;
  gradient: string[];
}) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("bank_accounts")
    .insert({
      id: crypto.randomUUID(),
      user_id: userId,
      name: values.name,
      bank_name: values.bank_name,
      type: values.type,
      account_number: values.account_number || null,
      balance: values.balance,
      color: values.color,
      logo: values.logo,
      gradient: values.gradient,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateFinancePages();
  return { success: true, data };
}

export async function updateBankAccount(values: {
  id: string;
  name: string;
  bank_name: string;
  type: "bank" | "ewallet" | "cash";
  account_number?: string | null;
  balance: number;
  color: string;
  logo: string;
  gradient: string[];
  recordAsTransaction?: boolean;
  reconciliationNote?: string;
  reconciliationCategory?: string;
}) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  if (!values.id) {
    return { success: false, error: "Rekening tidak ditemukan." };
  }

  if (!values.name?.trim()) {
    return { success: false, error: "Nama rekening tidak boleh kosong." };
  }

  if (!Number.isFinite(values.balance) || values.balance < 0) {
    return { success: false, error: "Saldo harus berupa angka nol atau lebih." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: currentAccount, error: fetchError } = await (supabase as any)
    .from("bank_accounts")
    .select("id, name, balance")
    .eq("id", values.id)
    .eq("user_id", userId)
    .single();

  if (fetchError || !currentAccount) {
    return { success: false, error: fetchError?.message || "Rekening tidak ditemukan." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("bank_accounts")
    .update({
      name: values.name.trim(),
      bank_name: values.bank_name,
      type: values.type,
      account_number: values.account_number?.trim() || null,
      balance: values.balance,
      color: values.color,
      logo: values.logo,
      gradient: values.gradient,
      updated_at: new Date().toISOString(),
    })
    .eq("id", values.id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  const { summary: reconciliation, error: reconciliationError } =
    await recordBalanceReconciliation(
      supabase,
      userId,
      {
        id: currentAccount.id,
        name: values.name.trim() || currentAccount.name,
        balance: Number(currentAccount.balance),
      },
      values.balance,
      {
        recordAsTransaction: values.recordAsTransaction,
        reconciliationNote: values.reconciliationNote,
        reconciliationCategory: values.reconciliationCategory,
      }
    );

  if (reconciliationError) {
    return { success: false, error: reconciliationError };
  }

  revalidateFinancePages();
  return { success: true, data, reconciliation };
}

export async function updateBankAccountBalance(values: {
  id: string;
  balance: number;
  recordAsTransaction?: boolean;
  reconciliationNote?: string;
  reconciliationCategory?: string;
}) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  if (!values.id) {
    return { success: false, error: "Rekening tidak ditemukan." };
  }

  if (!Number.isFinite(values.balance) || values.balance < 0) {
    return { success: false, error: "Saldo harus berupa angka nol atau lebih." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: currentAccount, error: fetchError } = await (supabase as any)
    .from("bank_accounts")
    .select("id, name, balance")
    .eq("id", values.id)
    .eq("user_id", userId)
    .single();

  if (fetchError || !currentAccount) {
    return { success: false, error: fetchError?.message || "Rekening tidak ditemukan." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("bank_accounts")
    .update({
      balance: values.balance,
      updated_at: new Date().toISOString(),
    })
    .eq("id", values.id)
    .eq("user_id", userId)
    .select("id, balance")
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  const { summary: reconciliation, error: reconciliationError } =
    await recordBalanceReconciliation(
      supabase,
      userId,
      {
        id: currentAccount.id,
        name: currentAccount.name,
        balance: Number(currentAccount.balance),
      },
      values.balance,
      {
        recordAsTransaction: values.recordAsTransaction,
        reconciliationNote: values.reconciliationNote,
        reconciliationCategory: values.reconciliationCategory,
      }
    );

  if (reconciliationError) {
    return { success: false, error: reconciliationError };
  }

  revalidateFinancePages();
  return { success: true, data, reconciliation };
}

export async function deleteBankAccount(id: string) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  if (!id) {
    return { success: false, error: "Rekening tidak ditemukan." };
  }

  // Cek apakah ada riwayat transaksi yang terhubung dengan rekening ini
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { count, error: countError } = await (supabase as any)
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .or(`bank_account_id.eq.${id},transfer_account_id.eq.${id}`);

  if (countError) {
    return { success: false, error: countError.message };
  }

  if (count && count > 0) {
    return {
      success: false,
      error: `Rekening tidak dapat dihapus karena memiliki ${count} riwayat transaksi. Hapus atau pindahkan transaksi tersebut terlebih dahulu.`,
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("bank_accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateFinancePages();
  return { success: true };
}

// ── Delete Transaction ──────────────────────────────────────────────────────
