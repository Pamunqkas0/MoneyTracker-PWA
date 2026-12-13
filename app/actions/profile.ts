"use server";

import { revalidatePath } from "next/cache";

import { getAuthenticatedUserId } from "./_shared";

export async function getTelegramStatus() {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: profile, error } = await (supabase as any)
    .from("profiles")
    .select("telegram_chat_id, telegram_pairing_code, telegram_pairing_expires_at")
    .eq("id", userId)
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  const isConnected = !!profile?.telegram_chat_id;
  const isCodeActive = profile?.telegram_pairing_code && profile?.telegram_pairing_expires_at 
    ? new Date(profile.telegram_pairing_expires_at) > new Date()
    : false;

  return {
    success: true,
    isConnected,
    telegramChatId: profile?.telegram_chat_id || null,
    pairingCode: isCodeActive ? profile?.telegram_pairing_code : null,
  };
}

export async function generateTelegramPairingCode() {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // Generate 6-digit random code: MT-XXXXXX
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  const code = `MT-${randomNum}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 menit

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("profiles")
    .update({
      telegram_pairing_code: code,
      telegram_pairing_expires_at: expiresAt,
    })
    .eq("id", userId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, code };
}

export async function disconnectTelegram() {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("profiles")
    .update({
      telegram_chat_id: null,
      telegram_pairing_code: null,
      telegram_pairing_expires_at: null,
    })
    .eq("id", userId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/dashboard/profile");
  return { success: true };
}

export interface MonthlyWrapDigestPayload {
  periodLabel: string;
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  savingsRate: number;
  topCategoryLabel: string;
  topCategoryAmount: number;
  totalBalance: number;
  transactionCount: number;
}

export async function sendMonthlyWrapToTelegram(payload: MonthlyWrapDigestPayload) {
  const { supabase, userId } = await getAuthenticatedUserId();

  if (!userId) {
    return { success: false, error: "Anda harus login terlebih dahulu." };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: profile, error } = await (supabase as any)
    .from("profiles")
    .select("telegram_chat_id")
    .eq("id", userId)
    .single();

  if (error || !profile?.telegram_chat_id) {
    return {
      success: false,
      needsConnect: true,
      error: "Akun Telegram belum terhubung. Hubungkan terlebih dahulu di halaman Profil.",
    };
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return {
      success: false,
      error: "Token Bot Telegram belum dikonfigurasi pada server.",
    };
  }

  const formatRp = (val: number) =>
    `${val < 0 ? "-Rp " : "Rp "}${Math.abs(Math.round(val)).toLocaleString("id-ID")}`;

  const escapeHtml = (str: string) =>
    str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const statusEmoji = payload.netCashflow >= 0 ? "🟢" : "🟠";
  const text = [
    `<b>📊 Rekap Bulanan SavOr (${escapeHtml(payload.periodLabel)})</b>`,
    ``,
    `• <b>Pemasukan:</b> ${formatRp(payload.totalIncome)}`,
    `• <b>Pengeluaran:</b> ${formatRp(payload.totalExpense)}`,
    `• <b>Arus Kas Bersih:</b> ${statusEmoji} ${payload.netCashflow >= 0 ? "+" : ""}${formatRp(payload.netCashflow)}`,
    `• <b>Savings Rate:</b> ${payload.savingsRate}%`,
    `• <b>Kategori Terbesar:</b> ${escapeHtml(payload.topCategoryLabel)} (${formatRp(payload.topCategoryAmount)})`,
    `• <b>Total Saldo Saat Ini:</b> ${formatRp(payload.totalBalance)}`,
    `• <b>Jumlah Transaksi:</b> ${payload.transactionCount} catatan`,
  ].join("\n");

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: profile.telegram_chat_id,
        text,
        parse_mode: "HTML",
      }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      return {
        success: false,
        error: errBody?.description || "Gagal mengirim pesan ke Telegram.",
      };
    }

    return { success: true };
  } catch {
    return {
      success: false,
      error: "Tidak dapat terhubung ke server Telegram. Coba lagi nanti.",
    };
  }
}
