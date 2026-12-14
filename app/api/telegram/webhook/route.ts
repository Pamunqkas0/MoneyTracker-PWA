import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { revalidateFinancePages } from "@/app/actions/_shared";
import {
  detectCanonicalBankFromText,
  matchUserBankAccount,
  isLikelySelfRecipient,
} from "@/lib/bank-detection";
import {
  ALLOWED_AUTO_CATEGORIES,
  normalizeReceiptAmount,
  extractFallbackAmount,
  parseTransactionWithGemini,
  buildNotesWithReference,
  findDuplicateTransaction,
} from "@/lib/receipt-ai";

export const runtime = "nodejs";

// Helper function untuk mengirim pesan balasan ke Telegram
async function sendTelegramMessage(chatId: number, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN is not defined in environment variables.");
    return;
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
      }),
    });
    if (!res.ok) {
      console.error("Gagal mengirim pesan Telegram:", await res.text());
    }
  } catch (err) {
    console.error("Error sending Telegram message:", err);
  }
}

async function downloadTelegramImageAsBase64(fileId: string, fallbackMime = "image/jpeg") {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;

  const metaRes = await fetch(
    `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`,
    { signal: AbortSignal.timeout(15_000) }
  );
  if (!metaRes.ok) return null;
  const metaJson = await metaRes.json();
  const filePath = metaJson?.result?.file_path;
  if (typeof filePath !== "string" || !filePath) return null;

  const fileRes = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`, {
    signal: AbortSignal.timeout(20_000),
  });
  if (!fileRes.ok) return null;

  const buffer = Buffer.from(await fileRes.arrayBuffer());
  if (buffer.byteLength > 10 * 1024 * 1024) return null;

  const lowerPath = filePath.toLowerCase();
  const mimeType = lowerPath.endsWith(".png")
    ? "image/png"
    : lowerPath.endsWith(".webp")
      ? "image/webp"
      : fallbackMime;

  return {
    mimeType,
    data: buffer.toString("base64"),
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = body?.message;

    if (!message || !message.chat?.id) {
      return NextResponse.json({ ok: true });
    }

    const chatId: number = message.chat.id;
    const text = typeof message.text === "string" ? message.text.trim() : "";
    const caption = typeof message.caption === "string" ? message.caption.trim() : "";
    const hasPhoto = Array.isArray(message.photo) && message.photo.length > 0;
    const hasImageDoc =
      Boolean(message.document?.file_id) &&
      typeof message.document?.mime_type === "string" &&
      /^image\/(jpeg|png|webp|heic)$/i.test(message.document.mime_type);

    if (!text && !hasPhoto && !hasImageDoc) {
      return NextResponse.json({ ok: true });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("Supabase environment variables are missing (URL or Service Role Key).");
      await sendTelegramMessage(chatId, "⚠️ Sistem sedang mengalami kendala konfigurasi. Silakan hubungi admin.");
      return NextResponse.json({ ok: true });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
      },
    });

    // ── KASUS 1: Perintah Pendaftaran / Pairing (/start <kode>) ─────────────────
    if (text.startsWith("/start")) {
      const parts = text.split(/\s+/);
      if (parts.length > 1) {
        const pairingCode = parts[1].trim();

        const { data: profile, error: findError } = await supabaseAdmin
          .from("profiles")
          .select("id, full_name, email, telegram_pairing_expires_at")
          .eq("telegram_pairing_code", pairingCode)
          .maybeSingle();

        if (findError || !profile) {
          await sendTelegramMessage(
            chatId,
            "❌ *Kode pairing tidak valid.*\nSilakan generate kode baru dari halaman Setelan Profil di MoneyTracker."
          );
          return NextResponse.json({ ok: true });
        }

        const expiresAt = new Date(profile.telegram_pairing_expires_at);
        if (expiresAt < new Date()) {
          await sendTelegramMessage(
            chatId,
            "❌ *Kode pairing telah kedaluwarsa (aktif 10 menit).*\nSilakan generate ulang kode baru dari web."
          );
          return NextResponse.json({ ok: true });
        }

        const { error: updateError } = await supabaseAdmin
          .from("profiles")
          .update({
            telegram_chat_id: chatId.toString(),
            telegram_pairing_code: null,
            telegram_pairing_expires_at: null,
          })
          .eq("id", profile.id);

        if (updateError) {
          console.error("Error updating profile with telegram chat id:", updateError);
          await sendTelegramMessage(chatId, "❌ Gagal menghubungkan Telegram ke akun Anda. Silakan coba beberapa saat lagi.");
        } else {
          const userName = profile.full_name || profile.email?.split("@")[0] || "Pengguna";
          await sendTelegramMessage(
            chatId,
            `🎉 *Koneksi Berhasil!*\n\nHalo *${userName}*, akun Telegram Anda sekarang telah terhubung dengan MoneyTracker.\n\nAnda kini bisa mencatat transaksi lewat chat teks atau cukup *kirim screenshot bukti transfer / struk* ke bot ini.`
          );
        }
        return NextResponse.json({ ok: true });
      }
    }

    // ── KASUS 2: Bantuan (/help) atau /start tanpa kode ────────────────────────
    if (text === "/help" || text === "/start") {
      const helpText =
        `💡 *Panduan Penggunaan MoneyTracker Bot*\n\n` +
        `1️⃣ *Catat via Screenshot / Foto Struk (Otomatis AI)*\n` +
        `Cukup kirim atau forward screenshot bukti transfer / QRIS (Superbank, Krom, DANA, ShopeePay, GoPay, Bank Jago, BluBCA, SeaBank, Mandiri, BCA, dll.). Bot otomatis mendeteksi bank sumber, transfer internal, pemasukan, pengeluaran, dan mencegah duplikat.\n\n` +
        `2️⃣ *Catat via Chat Teks*\n` +
        `• *Pengeluaran*: \`[nominal] [keterangan]\` -> \`25000 kopi\`\n` +
        `• *Pemasukan*: \`+[nominal] [keterangan]\` -> \`+500000 bonus\`\n\n` +
        `⚡ *Tag Rekening & Kategori*:\n` +
        `\`[nominal] [keterangan] @[rekening] #[kategori]\`\n` +
        `• \`25000 Nasi Padang @bca #makanan\`\n` +
        `• \`12000 parkir @cash #transportasi\``;
      await sendTelegramMessage(chatId, helpText);
      return NextResponse.json({ ok: true });
    }

    // Cari profil user berdasarkan telegram_chat_id
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name")
      .eq("telegram_chat_id", chatId.toString())
      .maybeSingle();

    if (profileError || !profile) {
      await sendTelegramMessage(
        chatId,
        "⚠️ *Telegram Anda belum terhubung.*\n\nSilakan masuk ke halaman *Setelan Profil* di web MoneyTracker, klik 'Hubungkan Telegram', lalu ikuti petunjuknya."
      );
      return NextResponse.json({ ok: true });
    }

    // ── KASUS 3: Catat Otomatis via Foto / Screenshot Bukti Transaksi ──────────
    if (hasPhoto || hasImageDoc) {
      const fileId = hasPhoto
        ? message.photo[message.photo.length - 1]?.file_id
        : message.document?.file_id;

      if (!fileId) {
        await sendTelegramMessage(chatId, "❌ Gambar tidak dapat dibaca. Coba kirim ulang screenshot.");
        return NextResponse.json({ ok: true });
      }

      const imageInput = await downloadTelegramImageAsBase64(
        fileId,
        hasImageDoc ? message.document.mime_type : "image/jpeg"
      );

      if (!imageInput) {
        await sendTelegramMessage(chatId, "❌ Gagal mengunduh gambar dari Telegram (maks. 10 MB).");
        return NextResponse.json({ ok: true });
      }

      const parsed = await parseTransactionWithGemini(caption || null, imageInput);
      let amount = normalizeReceiptAmount(parsed.amount);
      if ((!Number.isSafeInteger(amount) || amount <= 0) && caption) {
        amount = extractFallbackAmount(caption);
      }

      if (!Number.isSafeInteger(amount) || amount <= 0) {
        await sendTelegramMessage(
          chatId,
          "⚠️ *Nominal tidak terbaca dari gambar.*\nPastikan screenshot menampilkan angka rupiah transaksi yang jelas lalu kirim ulang."
        );
        return NextResponse.json({ ok: true });
      }

      const date =
        typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
          ? parsed.date
          : new Date().toISOString().slice(0, 10);

      const refNumber = typeof parsed.reference_number === "string" ? parsed.reference_number.trim() : "";
      const destBankHint = typeof parsed.destination_bank === "string" ? parsed.destination_bank.trim() : "";
      const destAccNum =
        typeof parsed.destination_account_number === "string"
          ? parsed.destination_account_number.trim()
          : "";
      const recipientName = typeof parsed.recipient_name === "string" ? parsed.recipient_name.trim() : "";

      const refBankDetected = detectCanonicalBankFromText(`${refNumber} ${caption}`);
      const geminiBankHint = typeof parsed.bank_name === "string" ? parsed.bank_name.trim() : "";
      const bankHint =
        refBankDetected &&
        (!geminiBankHint ||
          detectCanonicalBankFromText(geminiBankHint) === detectCanonicalBankFromText(destBankHint))
          ? refBankDetected
          : geminiBankHint || refBankDetected || "";

      const rawType =
        parsed.type === "income" ? "income" : parsed.type === "transfer" ? "transfer" : "expense";
      const merchant =
        typeof parsed.merchant_name === "string" && parsed.merchant_name.trim()
          ? parsed.merchant_name.trim().slice(0, 160)
          : bankHint
            ? `Transaksi ${bankHint}`
            : "Transaksi Screenshot";
      const categorySlug =
        typeof parsed.category === "string" &&
        ALLOWED_AUTO_CATEGORIES.has(parsed.category.toLowerCase())
          ? parsed.category.toLowerCase()
          : "other";

      const { data: accounts, error: accountError } = await supabaseAdmin
        .from("bank_accounts")
        .select("id, name, bank_name, account_number, balance")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: true });

      if (accountError || !accounts || accounts.length === 0) {
        await sendTelegramMessage(
          chatId,
          "❌ Anda belum memiliki Rekening/Dompet. Silakan buat minimal 1 rekening di web dashboard."
        );
        return NextResponse.json({ ok: true });
      }

      const detectedSourceAccount = matchUserBankAccount(accounts, bankHint, undefined);
      const account =
        detectedSourceAccount ??
        accounts.find((item) => /utama|default|tunai|cash|dompet/i.test(item.name)) ??
        accounts[0];

      const matchedDestAccount =
        destBankHint || destAccNum
          ? matchUserBankAccount(accounts, destBankHint, destAccNum, account.id)
          : undefined;

      const ownerFullName = typeof profile.full_name === "string" ? profile.full_name : "";
      const matchedByAccountNumber = Boolean(
        matchedDestAccount && destAccNum && destAccNum.replace(/\D/g, "").length >= 4
      );
      const matchedBySelfName = Boolean(
        matchedDestAccount && isLikelySelfRecipient(recipientName || merchant, ownerFullName)
      );

      const isInternalTransfer =
        rawType !== "income" &&
        Boolean(matchedDestAccount) &&
        (matchedByAccountNumber || matchedBySelfName || rawType === "transfer");

      const finalType: "income" | "expense" | "transfer" = isInternalTransfer
        ? "transfer"
        : rawType === "income"
          ? "income"
          : "expense";

      const finalMerchant = isInternalTransfer
        ? `Transfer ke ${matchedDestAccount!.name}`
        : merchant;

      const dupCheck = await findDuplicateTransaction(supabaseAdmin, {
        userId: profile.id,
        date,
        amount,
        bankAccountId: account.id,
        type: finalType,
        referenceNumber: refNumber,
      });

      const formattedAmount = new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(amount);

      if (dupCheck.isDuplicate) {
        await sendTelegramMessage(
          chatId,
          `⚠️ *Duplikat Dilewati*\n\n${dupCheck.reason}\n\n📝 *${finalMerchant}*\n💵 *${formattedAmount}* (${account.name})`
        );
        return NextResponse.json({ ok: true });
      }

      let selectedCategory = "transfer";
      let categoryDisplayName = "Transfer";

      if (finalType !== "transfer") {
        const { data: categories } = await supabaseAdmin
          .from("categories")
          .select("slug, name")
          .eq("user_id", profile.id)
          .eq("type", finalType);
        const matchedCat =
          categories?.find((c) => c.slug.toLowerCase() === categorySlug) ??
          categories?.find((c) => /^(other|lainnya)$/.test(c.slug.toLowerCase())) ??
          null;
        selectedCategory = matchedCat?.slug ?? categorySlug;
        categoryDisplayName = matchedCat?.name ?? selectedCategory;
      }

      const notes = buildNotesWithReference(parsed.notes, refNumber, "Screenshot Telegram");

      const { error: insertError } = await supabaseAdmin.from("transactions").insert({
        id: crypto.randomUUID(),
        user_id: profile.id,
        name: finalMerchant,
        amount,
        type: finalType,
        category: selectedCategory,
        date,
        notes,
        bank_account_id: account.id,
        transfer_account_id: isInternalTransfer ? matchedDestAccount!.id : null,
      });

      if (insertError) {
        await sendTelegramMessage(chatId, `❌ Gagal mencatat transaksi: ${insertError.message}`);
        return NextResponse.json({ ok: true });
      }

      const nowIso = new Date().toISOString();
      if (isInternalTransfer && matchedDestAccount) {
        await Promise.all([
          supabaseAdmin
            .from("bank_accounts")
            .update({ balance: Number(account.balance) - amount, updated_at: nowIso })
            .eq("id", account.id),
          supabaseAdmin
            .from("bank_accounts")
            .update({ balance: Number(matchedDestAccount.balance) + amount, updated_at: nowIso })
            .eq("id", matchedDestAccount.id),
        ]);
      } else {
        const delta = finalType === "income" ? amount : -amount;
        await supabaseAdmin
          .from("bank_accounts")
          .update({ balance: Number(account.balance) + delta, updated_at: nowIso })
          .eq("id", account.id);

        if (finalType === "expense") {
          const { data: budget } = await supabaseAdmin
            .from("budget_items")
            .select("id, spent")
            .eq("user_id", profile.id)
            .eq("category", selectedCategory)
            .maybeSingle();

          if (budget) {
            await supabaseAdmin
              .from("budget_items")
              .update({ spent: Math.max(0, Number(budget.spent) + amount) })
              .eq("id", budget.id);
          }
        }
      }

      revalidateFinancePages();

      const typeLabel =
        finalType === "transfer"
          ? "🔄 Transfer Internal"
          : finalType === "income"
            ? "💰 Pemasukan"
            : "💸 Pengeluaran";
      const accountLine =
        isInternalTransfer && matchedDestAccount
          ? `${account.name} -> ${matchedDestAccount.name}`
          : account.name;

      await sendTelegramMessage(
        chatId,
        `✅ *Screenshot Berhasil Dicatat!*\n\n` +
          `📌 *Jenis*: ${typeLabel}\n` +
          `📝 *Keterangan*: ${finalMerchant}\n` +
          `🏷️ *Kategori*: ${categoryDisplayName}\n` +
          `💵 *Nominal*: *${formattedAmount}*\n` +
          `💳 *Rekening*: ${accountLine}\n` +
          `📅 *Tanggal*: ${date}`
      );

      return NextResponse.json({ ok: true });
    }

    // ── KASUS 4: Transaksi Teks Biasa (misal: "25000 kopi" atau "+500000 bonus") ──
    const txRegex = /^(\+)?([\d.,]+)\s+(.+)$/;
    const match = text.match(txRegex);

    if (!match) {
      await sendTelegramMessage(
        chatId,
        "🤔 *Format tidak dikenali.*\n\nKirim *screenshot bukti transaksi* secara langsung, atau ketik:\n- `[nominal] [nama]` untuk pengeluaran\n- `+[nominal] [nama]` untuk pemasukan\n\nContoh: `15000 nasi uduk` atau `+1000000 gaji bulanan`"
      );
      return NextResponse.json({ ok: true });
    }

    const isIncome = !!match[1];
    const amountRaw = match[2].replace(/[.,]/g, "");
    const amount = parseFloat(amountRaw);
    const rawRest = match[3].trim();
    const type = isIncome ? "income" : "expense";

    if (isNaN(amount) || amount <= 0) {
      await sendTelegramMessage(chatId, "❌ Nominal transaksi harus berupa angka positif yang valid.");
      return NextResponse.json({ ok: true });
    }

    const accountTagMatch = rawRest.match(/@(\S+)/);
    const accountTag = accountTagMatch ? accountTagMatch[1].toLowerCase() : null;

    const categoryTagMatch = rawRest.match(/#(\S+)/);
    const categoryTag = categoryTagMatch ? categoryTagMatch[1].toLowerCase() : null;

    let cleanName = rawRest
      .replace(/@\S+/g, "")
      .replace(/#\S+/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanName) {
      cleanName = "Transaksi via Telegram";
    }

    const { data: accounts, error: accountError } = await supabaseAdmin
      .from("bank_accounts")
      .select("id, name, balance")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: true });

    if (accountError || !accounts || accounts.length === 0) {
      await sendTelegramMessage(
        chatId,
        "❌ Anda belum memiliki Rekening/Dompet. Silakan buat minimal 1 rekening (misal: Uang Tunai) di web dashboard."
      );
      return NextResponse.json({ ok: true });
    }

    const defaultAccount =
      accounts.find(
        (acc) =>
          acc.name.toLowerCase().includes("cash") ||
          acc.name.toLowerCase().includes("tunai") ||
          acc.name.toLowerCase().includes("dompet")
      ) || accounts[0];

    let selectedAccount = defaultAccount;
    if (accountTag) {
      const matchedAcc = accounts.find((acc) => acc.name.toLowerCase().includes(accountTag));
      if (matchedAcc) {
        selectedAccount = matchedAcc;
      }
    }

    const { data: userCategories } = await supabaseAdmin
      .from("categories")
      .select("slug, name")
      .eq("user_id", profile.id)
      .eq("type", type);

    let selectedCategory = "other";
    let selectedCategoryName = "Lainnya";

    if (categoryTag && userCategories) {
      const matchedCat = userCategories.find(
        (cat) =>
          cat.slug.toLowerCase() === categoryTag ||
          cat.name.toLowerCase().includes(categoryTag)
      );
      if (matchedCat) {
        selectedCategory = matchedCat.slug;
        selectedCategoryName = matchedCat.name;
      }
    }

    const transactionId = crypto.randomUUID();
    const dateToday = new Date().toISOString().split("T")[0];

    const { error: insertTxError } = await supabaseAdmin.from("transactions").insert({
      id: transactionId,
      user_id: profile.id,
      name: cleanName,
      amount,
      type,
      category: selectedCategory,
      date: dateToday,
      bank_account_id: selectedAccount.id,
      notes: "Dicatat otomatis via Telegram Bot",
    });

    if (insertTxError) {
      console.error("Error inserting transaction via Telegram:", insertTxError);
      await sendTelegramMessage(chatId, `❌ Gagal mencatat transaksi: ${insertTxError.message}`);
      return NextResponse.json({ ok: true });
    }

    const delta = type === "income" ? amount : -amount;
    const newBalance = Number(selectedAccount.balance) + delta;

    const { error: updateAccError } = await supabaseAdmin
      .from("bank_accounts")
      .update({
        balance: newBalance,
        updated_at: new Date().toISOString(),
      })
      .eq("id", selectedAccount.id);

    if (updateAccError) {
      console.error("Error updating account balance:", updateAccError);
    }

    if (type === "expense") {
      const { data: budget } = await supabaseAdmin
        .from("budget_items")
        .select("id, spent")
        .eq("user_id", profile.id)
        .eq("category", selectedCategory)
        .maybeSingle();

      if (budget) {
        const newSpent = Math.max(0, Number(budget.spent) + amount);
        await supabaseAdmin
          .from("budget_items")
          .update({ spent: newSpent })
          .eq("id", budget.id);
      }
    }

    const formattedAmount = new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);

    const typeEmoji = type === "income" ? "💰 Pemasukan" : "💸 Pengeluaran";

    await sendTelegramMessage(
      chatId,
      `✅ *Transaksi Berhasil Dicatat!*\n\n` +
        `📌 *Jenis*: ${typeEmoji}\n` +
        `📝 *Keterangan*: ${cleanName}\n` +
        `🏷️ *Kategori*: ${selectedCategoryName}\n` +
        `💵 *Nominal*: *${formattedAmount}*\n` +
        `💳 *Rekening*: ${selectedAccount.name}\n\n` +
        `_Catatan berhasil disimpan ke dalam MoneyTracker Anda._`
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Telegram Webhook Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
