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

function jsonError(message: string, status: number) {
  return Response.json({ success: false, message }, { status });
}

function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization");
  return authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() ?? null;
}

async function resolveUserId(request: Request, bodyApiKey?: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const suppliedToken = getBearerToken(request) ?? request.headers.get("x-api-key") ?? bodyApiKey ?? null;

  if (!supabaseUrl || !anonKey || !suppliedToken) return null;

  // Supabase access tokens identify their owner directly and are preferred.
  if (suppliedToken.split(".").length === 3) {
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${suppliedToken}` } },
    });
    const { data, error } = await authClient.auth.getUser(suppliedToken);
    if (!error && data.user) return data.user.id;
    return null;
  }

  // A shared secret needs an explicit owner because it cannot identify a user.
  const configuredKey = process.env.AUTO_LOG_API_KEY;
  const configuredUserId = process.env.AUTO_LOG_USER_ID;
  if (!configuredKey || !configuredUserId || suppliedToken !== configuredKey) return null;
  return configuredUserId;
}

function extractImageInput(body: Record<string, unknown>) {
  const image = body.image ?? body.base64 ?? body.image_base64;
  if (typeof image !== "string") return null;
  const match = image.match(/^data:([^;,]+);base64,([\s\S]*)$/);
  return {
    mimeType: match?.[1] ?? (typeof body.mime_type === "string" ? body.mime_type : "image/jpeg"),
    data: (match?.[2] ?? image).replace(/\s/g, ""),
  };
}

function isInvalidSelfCapture(text: string) {
  const lower = text.toLowerCase();
  if (
    (lower.includes("ambil tangkapan layar") || lower.includes("take screenshot")) &&
    (lower.includes("ekstrak teks") || lower.includes("extract text") || lower.includes("dapatkan konten"))
  ) {
    return "Pintasan memotret layar editor Shortcuts itu sendiri, bukan layar struk. Buka layar struk pembayaran lalu jalankan pintasan (misalnya lewat Ketuk Belakang / Back Tap).";
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let body: Record<string, unknown> = {};
    let image: ReturnType<typeof extractImageInput> = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const textValue = form.get("text");
      body.text = typeof textValue === "string" ? textValue : "";
      const file = form.get("image") ?? form.get("file");
      if (file instanceof File) {
        if (file.size > 10 * 1024 * 1024) return jsonError("Ukuran gambar maksimal 10 MB.", 413);
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        for (const byte of bytes) binary += String.fromCharCode(byte);
        image = { mimeType: file.type || "image/jpeg", data: btoa(binary) };
      }
      body.api_key = form.get("api_key");
    } else {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return jsonError("Body JSON tidak valid.", 400);
      body = parsed as Record<string, unknown>;
      image = extractImageInput(body);
    }

    const bodyApiKey = typeof body.api_key === "string" ? body.api_key : undefined;
    const userId = await resolveUserId(request, bodyApiKey);
    if (!userId) return jsonError("Autentikasi tidak valid.", 401);

    const text = typeof body.text === "string" ? body.text.trim().slice(0, 30_000) : "";
    if (!text && !image) return jsonError("Kirim teks OCR atau gambar transaksi.", 400);
    if (image && (!image.data || image.data.length > 14_000_000 || !/^image\/(jpeg|png|webp|heic)$/i.test(image.mimeType))) {
      return jsonError("Gambar tidak valid atau terlalu besar.", 400);
    }

    if (text) {
      const selfCaptureError = isInvalidSelfCapture(text);
      if (selfCaptureError) return jsonError(selfCaptureError, 422);
    }

    const parsed = await parseTransactionWithGemini(text || null, image);
    let amount = normalizeReceiptAmount(parsed.amount);
    if ((!Number.isSafeInteger(amount) || amount <= 0) && text) {
      amount = extractFallbackAmount(text);
    }
    const date = typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
      ? parsed.date
      : new Date().toISOString().slice(0, 10);

    const refNumber = typeof parsed.reference_number === "string" ? parsed.reference_number.trim() : "";
    const destBankHint = typeof parsed.destination_bank === "string" ? parsed.destination_bank.trim() : "";
    const destAccNum = typeof parsed.destination_account_number === "string" ? parsed.destination_account_number.trim() : "";
    const recipientName = typeof parsed.recipient_name === "string" ? parsed.recipient_name.trim() : "";

    const refBankDetected = detectCanonicalBankFromText(`${refNumber} ${text}`);
    const geminiBankHint = typeof parsed.bank_name === "string" ? parsed.bank_name.trim() : "";
    const bankHint =
      refBankDetected && (!geminiBankHint || detectCanonicalBankFromText(geminiBankHint) === detectCanonicalBankFromText(destBankHint))
        ? refBankDetected
        : geminiBankHint || refBankDetected || "";

    const rawType = parsed.type === "income" ? "income" : parsed.type === "transfer" ? "transfer" : "expense";
    const merchant = typeof parsed.merchant_name === "string" && parsed.merchant_name.trim()
      ? parsed.merchant_name.trim().slice(0, 160)
      : bankHint
        ? `Transaksi ${bankHint}`
        : "Transaksi";
    const categorySlug = typeof parsed.category === "string" && ALLOWED_AUTO_CATEGORIES.has(parsed.category.toLowerCase())
      ? parsed.category.toLowerCase()
      : "other";

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      const preview = text ? ` (OCR: "${text.replace(/\s+/g, " ").slice(0, 80)}")` : "";
      return jsonError(`Nominal transaksi baru tidak terbaca jelas${preview}. Ambil screenshot struk atau notifikasi pembayaran yang memuat nominal, lalu jalankan pintasan lagi.`, 422);
    }

    const formattedAmount = new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);

    if (body.dry_run === true) {
      return Response.json({
        success: true,
        dry_run: true,
        message: "Simulasi berhasil. Transaksi tidak disimpan dan saldo tidak diubah.",
        data: {
          merchant,
          amount,
          type: rawType,
          formatted_amount: formattedAmount,
          category: rawType === "transfer" ? "transfer" : categorySlug,
          date,
          notes: buildNotesWithReference(parsed.notes, refNumber),
          bank: bankHint || null,
          destination_bank: destBankHint || null,
          destination_account_number: destAccNum || null,
          reference_number: refNumber || null,
        },
      });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) return jsonError("Konfigurasi Supabase server belum lengkap.", 500);
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    const [{ data: accounts, error: accountError }, { data: profileData }] = await Promise.all([
      supabase
        .from("bank_accounts")
        .select("id, name, bank_name, account_number, balance")
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),
      supabase
        .from("profiles")
        .select("full_name")
        .eq("id", userId)
        .maybeSingle(),
    ]);
    if (accountError) throw new Error("Gagal mengambil rekening pengguna.");
    if (!accounts?.length) return jsonError("Buat rekening atau dompet terlebih dahulu.", 422);

    const detectedSourceAccount = matchUserBankAccount(accounts, bankHint, undefined);
    const account =
      detectedSourceAccount ??
      accounts.find((item) => /utama|default|tunai|cash|dompet/i.test(item.name)) ??
      accounts[0];

    const matchedDestAccount =
      destBankHint || destAccNum
        ? matchUserBankAccount(accounts, destBankHint, destAccNum, account.id)
        : undefined;

    const ownerFullName = typeof profileData?.full_name === "string" ? profileData.full_name : "";
    const matchedByAccountNumber =
      Boolean(matchedDestAccount && destAccNum && destAccNum.replace(/\D/g, "").length >= 4);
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

    // Proteksi duplikat otomatis (cek No. Referensi & pemicu ganda <= 5 menit)
    const dupCheck = await findDuplicateTransaction(supabase, {
      userId,
      date,
      amount,
      bankAccountId: account.id,
      type: finalType,
      referenceNumber: refNumber,
    });

    if (dupCheck.isDuplicate) {
      return Response.json({
        success: true,
        duplicate: true,
        message: `Duplikat dilewati: ${dupCheck.reason}`,
        data: {
          merchant: finalMerchant,
          amount,
          type: finalType,
          formatted_amount: formattedAmount,
          bank: account.name,
          destination_bank: isInternalTransfer ? matchedDestAccount!.name : null,
        },
      });
    }

    let selectedCategory = "transfer";
    let categoryDisplayName = "Transfer";

    if (finalType !== "transfer") {
      const { data: categories } = await supabase
        .from("categories")
        .select("slug, name")
        .eq("user_id", userId)
        .eq("type", finalType);
      const category =
        categories?.find((item) => item.slug.toLowerCase() === categorySlug) ??
        categories?.find((item) => /^(other|lainnya)$/.test(item.slug.toLowerCase())) ??
        null;
      selectedCategory = category?.slug ?? categorySlug;
      categoryDisplayName = category?.name ?? selectedCategory;
    }

    const notes = buildNotesWithReference(parsed.notes, refNumber, "Auto-Log");

    const { error: insertError } = await supabase.from("transactions").insert({
      id: crypto.randomUUID(),
      user_id: userId,
      name: finalMerchant,
      amount,
      type: finalType,
      category: selectedCategory,
      date,
      notes,
      bank_account_id: account.id,
      transfer_account_id: isInternalTransfer ? matchedDestAccount!.id : null,
    });
    if (insertError) throw new Error("Transaksi gagal disimpan.");

    const nowIso = new Date().toISOString();
    if (isInternalTransfer && matchedDestAccount) {
      const sourceNewBalance = Number(account.balance) - amount;
      const destNewBalance = Number(matchedDestAccount.balance) + amount;
      const [srcRes, dstRes] = await Promise.all([
        supabase
          .from("bank_accounts")
          .update({ balance: sourceNewBalance, updated_at: nowIso })
          .eq("id", account.id)
          .eq("user_id", userId),
        supabase
          .from("bank_accounts")
          .update({ balance: destNewBalance, updated_at: nowIso })
          .eq("id", matchedDestAccount.id)
          .eq("user_id", userId),
      ]);
      if (srcRes.error) console.error("[auto-log] Saldo rekening asal gagal diperbarui:", srcRes.error.message);
      if (dstRes.error) console.error("[auto-log] Saldo rekening tujuan gagal diperbarui:", dstRes.error.message);
    } else {
      const newBalance = Number(account.balance) + (finalType === "income" ? amount : -amount);
      const { error: balanceError } = await supabase
        .from("bank_accounts")
        .update({ balance: newBalance, updated_at: nowIso })
        .eq("id", account.id)
        .eq("user_id", userId);
      if (balanceError) console.error("[auto-log] Saldo rekening gagal diperbarui:", balanceError.message);
    }

    revalidateFinancePages();

    return Response.json({
      success: true,
      message: isInternalTransfer
        ? `Transfer internal ${account.name} -> ${matchedDestAccount!.name} berhasil dicatat!`
        : "Transaksi berhasil dicatat!",
      data: {
        merchant: finalMerchant,
        amount,
        type: finalType,
        formatted_amount: formattedAmount,
        category: categoryDisplayName,
        bank: account.name,
        destination_bank: isInternalTransfer ? matchedDestAccount!.name : null,
      },
    });
  } catch (error) {
    console.error("[auto-log] Request gagal:", error);
    return jsonError(error instanceof Error && error.name === "TimeoutError" ? "Analisis transaksi melewati batas waktu." : "Gagal memproses transaksi.", 500);
  }
}
