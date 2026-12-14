import type { SupabaseClient } from "@supabase/supabase-js";

export interface ParsedAutoTransaction {
  merchant_name: string;
  amount: number;
  type: "expense" | "income" | "transfer";
  category: string;
  date: string;
  notes: string;
  bank_name?: string;
  destination_bank?: string;
  destination_account_number?: string;
  recipient_name?: string;
  reference_number?: string;
}

export interface ReceiptImageInput {
  mimeType: string;
  data: string;
}

export const ALLOWED_AUTO_CATEGORIES = new Set([
  "food",
  "shopping",
  "transport",
  "bills",
  "entertainment",
  "health",
  "education",
  "other",
]);

export function normalizeReceiptAmount(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.round(Math.abs(value)) : Number.NaN;
  }
  if (typeof value !== "string") return Number.NaN;

  const normalized = value.trim().toLowerCase().replace(/\s/g, "");
  const hasUnit = /(?:juta|jt|ribu|rb)\b/.test(normalized);
  const multiplier = /(?:juta|jt)\b/.test(normalized)
    ? 1_000_000
    : /(?:ribu|rb)\b/.test(normalized)
      ? 1_000
      : 1;
  let numeric = normalized
    .replace(/rp\.?|idr/g, "")
    .replace(/(?:rupiah|juta|jt|ribu|rb)\b/g, "")
    .replace(/^[+-]+/, "")
    .replace(/,-$/g, "")
    .replace(/[^\d.,]/g, "");

  if (!numeric) return Number.NaN;

  let numericValue: number;
  if (hasUnit) {
    numericValue = Number(numeric.replace(/\.(?=\d{3}(?:,|$))/g, "").replace(",", "."));
  } else {
    numeric = numeric.replace(/[.,]\d{2}$/, "");
    numericValue = Number(numeric.replace(/[.,]/g, ""));
  }
  const amount = Math.round(numericValue * multiplier);
  return Number.isSafeInteger(amount) ? amount : Number.NaN;
}

export function extractFallbackAmount(text: string): number {
  if (!text) return Number.NaN;

  const labeledRegex =
    /(?:grand\s*total|total\s*(?:pembayaran|tagihan|bayar|belanja|transaksi)?|jumlah\s*(?:tagihan|bayar|pembayaran)?|amount\s*due|nominal)\s*[:=-]?\s*([-+]?\s*(?:rp\.?|idr)\s*\d[\d.,]*(?:\s*(?:juta|jt|ribu|rb))?)/gi;
  const labeledMatches = Array.from(text.matchAll(labeledRegex));
  for (let i = labeledMatches.length - 1; i >= 0; i--) {
    const candidate = normalizeReceiptAmount(labeledMatches[i][1]);
    if (Number.isSafeInteger(candidate) && candidate > 0) {
      return candidate;
    }
  }

  const currencyRegex = /[-+]?\s*(?:rp\.?|idr)\s*\d[\d.,]*(?:\s*(?:juta|jt|ribu|rb))?/gi;
  const currencyMatches = Array.from(text.matchAll(currencyRegex));
  for (const match of currencyMatches) {
    const candidate = normalizeReceiptAmount(match[0]);
    if (Number.isSafeInteger(candidate) && candidate >= 100) {
      return candidate;
    }
  }

  return Number.NaN;
}

export async function parseTransactionWithGemini(
  text: string | null,
  image: ReceiptImageInput | null
): Promise<Partial<ParsedAutoTransaction>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY belum dikonfigurasi.");

  const today = new Date().toISOString().slice(0, 10);
  const prompt = `Analisis teks OCR atau screenshot bukti pembayaran/transfer/struk/invoice/rincian transaksi berikut untuk diekstrak ke pencatatan keuangan.

Aturan ekstraksi:
1. "amount": Ambil nominal uang transaksi sebagai integer POSITIF dalam rupiah (tanpa titik/koma dan tanpa sen desimal).
   - Contoh: "Rp50.000" -> 50000, "-Rp85.470,00" -> 85470, "Rp 25.000" -> 25000, "Rp 3,5 jt" -> 3500000.
   - Jika ada "Total", "Grand Total", "Total Pembayaran", atau "Jumlah", prioritaskan nilai "Total" atau "Jumlah" tersebut.
   - Struk atau halaman "Rincian transaksi" / "Detail Transaksi" dengan status "Selesai", "Transaksi berhasil", "Berhasil", atau "Sukses" ADALAH transaksi yang VALID, meskipun tanggalnya di masa lalu dan meskipun nama merchant tidak tertulis di layar.
   - Jangan mengambil ID transaksi, Order ID, RRN, PAN, nomor referensi, tanggal, atau jam sebagai nominal.
2. "merchant_name": Nama merchant/tujuan/toko atau nama penerima transfer (contoh: "PECEL LELE CAK HARRY", "Indomaret", "GOOGLE*GOOGLE ONE"). Jika tidak terlihat di layar, isi "Transaksi <nama bank>" atau "Transaksi".
3. "type":
   - Gunakan "income" jika jelas uang masuk (tanda "+Rp", "Dana Masuk", "Uang Masuk", "Transfer Masuk", "Top Up Berhasil", "Bunga Tabungan", "Cashback" sebagai transaksi utama).
   - Gunakan "transfer" jika ini adalah bukti transfer antar rekening/bank (ada bagian "Tujuan" + bank tujuan + "Metode Transfer: BI-Fast / Online / SKN" atau "Transfer Dana").
   - Gunakan "expense" untuk pembayaran belanja/QRIS/tagihan/pembelian keluar.
4. "category": Pilih satu dari: food, shopping, transport, bills, entertainment, health, education, other.
5. "date": Tanggal transaksi pada struk dalam format YYYY-MM-DD (contoh: "11 Des 2026" -> "2026-12-11", "06 Okt 2026" -> "2026-10-06"). Jika tidak ada tanggal, gunakan "${today}".
6. "bank_name": Nama bank/e-wallet SUMBER DANA (aplikasi yang menampilkan bukti transaksi ini), BUKAN bank tujuan dan BUKAN "Nama pengakuisisi" / acquirer QRIS!
   - PENTING untuk Superbank: Ikon centang bulat hijau lime cerah di atas, tombol "Share" hijau lime di bawah, "Sumber Dana: Tabungan Utama", dan kode referensi mengandung "FAMAIDJ1". WAJIB isi "bank_name": "Superbank".
   - PENTING untuk Krom Bank: Tampilan putih-navy dengan "Ringkasan Transaksi", "Sumber dana: Tabungan Utama", "Nomor referensi", atau banner biru muda "Transaksi ini mendapat cashback". ABAIKAN "Nama pengakuisisi" (seperti "BANK BRI"). WAJIB isi "bank_name": "Krom".
   - PENTING untuk DANA: Jika terlihat "Saldo DANA", "ID DANA", atau tombol "BUAT PATUNGAN", isi "bank_name": "DANA". Jangan tertukar dengan frasa umum "Sumber Dana" atau "Transfer Dana".
   - PENTING untuk ShopeePay: Jika terlihat header oranye "Rincian Pembayaran", "Lihat Bukti Transaksi yang Asli", "Total Penghematan", "Kamu Membayar", atau tombol oranye "Split Bill", WAJIB isi "bank_name": "ShopeePay" (dan tetap "expense" meskipun ada promo kecil "Cashback Rp5").
   - PENTING untuk Bank Jago: Jika terlihat kode "JAGBIDJA" pada ID Transaksi, "Dari: Kantong Utama", tombol kuning "Bagikan" & "Ulangi Transaksi", atau "Saya Butuh Bantuan", WAJIB isi "bank_name": "Bank Jago" (jangan tertukar dengan tujuan seperti ShopeePay/BCA di bagian atas).
   - PENTING untuk BluBCA: Jika terlihat "bluDebit Card", "No. Ref blu", atau "blu by BCA Digital" sebagai sumber, isi "bank_name": "BluBCA".
   - Contoh lain: "SeaBank", "Bank Mandiri" (Livin'), "BCA", "BRI", "BNI", "GoPay", "OVO".
7. "destination_bank": Jika transaksi berupa transfer, isi nama bank/e-wallet pada bagian "Tujuan" / "Penerima". Jika bukan transfer, isi string kosong.
8. "destination_account_number": Jika ada nomor rekening tujuan pada bagian "Tujuan", ekstrak angkanya saja. Jika tidak ada, isi string kosong.
9. "recipient_name": Nama pemilik rekening tujuan jika terlihat, atau string kosong.
10. "reference_number": Nomor Referensi / ID Transaksi jika terlihat, atau string kosong.
11. "notes": Ringkasan singkat (misal metode transfer BI-Fast / QRIS / ID singkat), atau string kosong.

Teks OCR:\n${text ?? "(tidak ada)"}`;

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (image) parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
          responseSchema: {
            type: "OBJECT",
            properties: {
              merchant_name: { type: "STRING" },
              amount: { type: "NUMBER" },
              type: { type: "STRING", enum: ["expense", "income", "transfer"] },
              category: {
                type: "STRING",
                enum: [
                  "food",
                  "shopping",
                  "transport",
                  "bills",
                  "entertainment",
                  "health",
                  "education",
                  "other",
                ],
              },
              date: { type: "STRING" },
              notes: { type: "STRING" },
              bank_name: { type: "STRING" },
              destination_bank: { type: "STRING" },
              destination_account_number: { type: "STRING" },
              recipient_name: { type: "STRING" },
              reference_number: { type: "STRING" },
            },
            required: [
              "merchant_name",
              "amount",
              "type",
              "category",
              "date",
              "notes",
              "bank_name",
              "destination_bank",
              "destination_account_number",
              "recipient_name",
              "reference_number",
            ],
          },
        },
      }),
      signal: AbortSignal.timeout(30_000),
    }
  );

  if (!response.ok) throw new Error("Gemini gagal menganalisis transaksi.");
  const result = await response.json();
  const output = result.candidates?.[0]?.content?.parts?.find((part: { text?: string }) => part.text)?.text;
  if (typeof output !== "string") throw new Error("Gemini tidak mengembalikan data transaksi.");
  const parsedJson = JSON.parse(output);
  return (Array.isArray(parsedJson) ? parsedJson[0] ?? {} : parsedJson) as Partial<ParsedAutoTransaction>;
}

export function buildNotesWithReference(
  rawNotes?: string | null,
  referenceNumber?: string | null,
  sourceTag?: string
): string | null {
  const parts: string[] = [];
  const cleanedNotes = (rawNotes || "").trim();
  const cleanedRef = (referenceNumber || "").trim();

  if (cleanedNotes) parts.push(cleanedNotes);
  if (cleanedRef && cleanedRef.length >= 6 && !cleanedNotes.toLowerCase().includes(cleanedRef.toLowerCase())) {
    parts.push(`Ref: ${cleanedRef}`);
  }
  if (sourceTag && parts.length === 0) {
    parts.push(sourceTag);
  }

  const combined = parts.join(" · ").slice(0, 500);
  return combined || null;
}

export async function findDuplicateTransaction(
  supabase: SupabaseClient,
  params: {
    userId: string;
    date: string;
    amount: number;
    bankAccountId: string;
    type: "income" | "expense" | "transfer";
    referenceNumber?: string | null;
  }
): Promise<{ isDuplicate: boolean; reason?: string; existingId?: string }> {
  const { data: candidates, error } = await supabase
    .from("transactions")
    .select("id, name, notes, created_at")
    .eq("user_id", params.userId)
    .eq("date", params.date)
    .eq("amount", params.amount)
    .eq("bank_account_id", params.bankAccountId)
    .eq("type", params.type)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error || !candidates || candidates.length === 0) {
    return { isDuplicate: false };
  }

  const refClean = (params.referenceNumber || "").trim().toLowerCase();
  if (refClean.length >= 6) {
    const exactRef = candidates.find(
      (tx) => typeof tx.notes === "string" && tx.notes.toLowerCase().includes(refClean)
    );
    if (exactRef) {
      return {
        isDuplicate: true,
        reason: "Nomor referensi transaksi sudah tercatat sebelumnya.",
        existingId: exactRef.id,
      };
    }
  }

  // Cegah pemicu ganda dalam 5 menit terakhir (mis. Back Tap iOS / forward Telegram 2x)
  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
  const recentMatch = candidates.find((tx) => {
    const createdMs = new Date(tx.created_at).getTime();
    return Number.isFinite(createdMs) && createdMs >= fiveMinutesAgo;
  });

  if (recentMatch) {
    return {
      isDuplicate: true,
      reason: "Transaksi yang sama baru saja dicatat dalam 5 menit terakhir.",
      existingId: recentMatch.id,
    };
  }

  return { isDuplicate: false };
}
