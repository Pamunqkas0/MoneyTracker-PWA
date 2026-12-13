export interface BankAccountCandidate {
  id: string;
  name: string;
  bank_name?: string | null;
  account_number?: string | null;
  balance?: number;
}

interface BankRule {
  canonical: string;
  aliases: string[];
  bicCodes: string[];
}

const BANK_RULES: BankRule[] = [
  {
    canonical: "Superbank",
    aliases: ["superbank", "super bank", "bank fama", "pt super bank"],
    bicCodes: ["famaidj1", "famaidja", "fama"],
  },
  {
    canonical: "BluBCA",
    aliases: ["blubca", "blu by bca", "bca digital", "bcadigital", "bludebit", "no. ref blu", "bluaccount", "blu"],
    bicCodes: ["bbluidja", "bblu"],
  },
  {
    canonical: "SeaBank",
    aliases: ["seabank", "sea bank", "bank kesejahteraan ekonomi"],
    bicCodes: ["bkekidja", "bkek"],
  },
  {
    canonical: "Bank Jago",
    aliases: ["bank jago", "jago", "bank artos", "kantong utama"],
    bicCodes: ["jagbidja", "jagoidja", "artoidja", "jagb"],
  },
  {
    canonical: "Krom",
    aliases: ["krom", "krom bank", "bank bisnis internasional"],
    bicCodes: ["bbijidja", "bbij"],
  },
  {
    canonical: "Bank Mandiri",
    aliases: ["bank mandiri", "mandiri", "livin"],
    bicCodes: ["bmriidja", "bmri"],
  },
  {
    canonical: "BCA",
    aliases: ["bank central asia", "mybca", "m-bca", "klikbca", "bca"],
    bicCodes: ["cenaidja", "cena"],
  },
  {
    canonical: "BRI",
    aliases: ["bank rakyat indonesia", "brimo", "bri"],
    bicCodes: ["brinidja", "brin"],
  },
  {
    canonical: "BNI",
    aliases: ["bank negara indonesia", "wondr", "bni"],
    bicCodes: ["bninidja", "bnin"],
  },
  {
    canonical: "CIMB Niaga",
    aliases: ["cimb niaga", "cimb", "octo mobile"],
    bicCodes: ["bniaidja", "bnia"],
  },
  {
    canonical: "GoPay",
    aliases: ["gopay saldo", "gopay tabungan", "gopay", "go-pay", "bagi bukti bayar"],
    bicCodes: [],
  },
  {
    canonical: "OVO",
    aliases: ["ovo"],
    bicCodes: [],
  },
  {
    canonical: "DANA",
    aliases: ["saldo dana", "id dana", "dana balance", "dompet dana", "buat patungan", "dana indonesia", "dana"],
    bicCodes: [],
  },
  {
    canonical: "ShopeePay",
    aliases: ["shopeepay", "shopee pay", "spay"],
    bicCodes: [],
  },
  {
    canonical: "LinkAja",
    aliases: ["linkaja", "link aja"],
    bicCodes: [],
  },
];

function normalizeAlphaNum(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Deteksi nama bank kanonik dari teks OCR, nomor referensi BI-Fast (contoh: FAMAIDJ1 -> Superbank),
 * atau petunjuk teks bebas.
 */
export function detectCanonicalBankFromText(rawText: string): string | null {
  if (!rawText) return null;

  // Hapus baris "Nama pengakuisisi: ..." / "Acquirer: ..." (bank penerima QRIS merchant, BUKAN bank sumber dana pengguna)
  const withoutAcquirer = rawText.replace(
    /(?:nama\s+pengakuisisi|pengakuisisi|acquirer(?:\s+name)?)\s*[:=-]?\s*[^\n\r]+/gi,
    " "
  );
  const lower = withoutAcquirer.toLowerCase();
  const compact = normalizeAlphaNum(withoutAcquirer);

  // Bersihkan frasa umum bahasa Indonesia yang memakai kata "dana" agar tidak salah deteksi sebagai e-wallet DANA
  const sanitizedForDana = lower.replace(
    /\b(sumber|transfer|tujuan|tarik|kirim|terima|pindah)\s+dana\b|\bdana\s+(masuk|keluar|darurat|tabungan)\b/gi,
    " "
  );

  // 1. Cek kode BIC / BI-Fast terlebih dahulu (paling akurat, misal FAMAIDJ1 pada No. Referensi Superbank)
  for (const rule of BANK_RULES) {
    for (const bic of rule.bicCodes) {
      if (compact.includes(bic)) {
        return rule.canonical;
      }
    }
  }

  // 2. Heuristik khusus layout KROM Bank (tidak menulis kata "Krom", ciri: "Ringkasan Transaksi" + "Sumber dana: Tabungan Utama" / "Nomor referensi" / "Transaksi ini mendapat cashback")
  if (
    (lower.includes("ringkasan transaksi") &&
      (lower.includes("tabungan utama") ||
        lower.includes("nomor referensi") ||
        lower.includes("transaksi ini mendapat cashback"))) ||
    lower.includes("transaksi ini mendapat cashback")
  ) {
    return "Krom";
  }

  // 2B. Heuristik khusus layout ShopeePay (ciri: "Rincian Pembayaran" + "Lihat Bukti Transaksi yang Asli" / "Total Penghematan" / "Kamu Membayar" / "Rincian Pesanan")
  if (
    lower.includes("lihat bukti transaksi yang asli") ||
    (lower.includes("rincian pembayaran") &&
      (lower.includes("total penghematan") ||
        lower.includes("kamu membayar") ||
        lower.includes("rincian pesanan")))
  ) {
    return "ShopeePay";
  }

  // 2C. Heuristik khusus layout Bank Jago (ciri: "Dari: Kantong Utama" / "Kantong" + "Ulangi Transaksi" / "Saya Butuh Bantuan")
  if (
    lower.includes("kantong utama") ||
    (lower.includes("saya butuh bantuan") && lower.includes("ulangi transaksi"))
  ) {
    return "Bank Jago";
  }

  // 3. Cek alias eksplisit (urut dari yang lebih spesifik seperti "blu by bca" sebelum "bca")
  for (const rule of BANK_RULES) {
    const textToScan = rule.canonical === "DANA" ? sanitizedForDana : lower;
    const compactToScan = rule.canonical === "DANA" ? normalizeAlphaNum(sanitizedForDana) : compact;
    for (const alias of rule.aliases) {
      if (alias.length <= 4 && !alias.includes(" ")) {
        const wordRegex = new RegExp(`\\b${alias}\\b`, "i");
        if (wordRegex.test(textToScan)) return rule.canonical;
      } else if (textToScan.includes(alias) || compactToScan.includes(normalizeAlphaNum(alias))) {
        return rule.canonical;
      }
    }
  }

  // 4. Heuristik khusus layout Superbank (tidak menulis kata "Superbank", ciri: "Tabungan Utama" + "No. Referensi" / "Tujuan Transfer" / "Metode Transfer", tanpa "Ringkasan Transaksi")
  if (
    lower.includes("tabungan utama") &&
    !lower.includes("ringkasan transaksi") &&
    (lower.includes("no. referensi") || lower.includes("tujuan transfer") || lower.includes("metode transfer"))
  ) {
    return "Superbank";
  }

  return null;
}

/**
 * Cocokkan nama bank atau nomor rekening ke salah satu rekening pengguna di database.
 */
export function matchUserBankAccount<T extends BankAccountCandidate>(
  accounts: T[],
  bankHint?: string | null,
  accountNumberHint?: string | null,
  excludeAccountId?: string | null
): T | undefined {
  const pool = excludeAccountId
    ? accounts.filter((acc) => acc.id !== excludeAccountId)
    : accounts;

  if (pool.length === 0) return undefined;

  // 1. Cocokkan berdasarkan 4+ digit terakhir nomor rekening (paling presisi!)
  const hintDigits = accountNumberHint ? normalizeDigits(accountNumberHint) : "";
  if (hintDigits.length >= 4) {
    const last4 = hintDigits.slice(-4);
    const byNumber = pool.find((acc) => {
      const accDigits = acc.account_number ? normalizeDigits(acc.account_number) : "";
      if (accDigits.length < 4) return false;
      return accDigits.endsWith(last4) || hintDigits.endsWith(accDigits.slice(-4));
    });
    if (byNumber) return byNumber;
  }

  // 2. Cocokkan berdasarkan nama bank / alias kanonik
  const rawHint = (bankHint || "").trim();
  if (!rawHint) return undefined;

  const canonical = detectCanonicalBankFromText(rawHint) || rawHint;
  const targetTokens = new Set<string>([
    normalizeAlphaNum(rawHint),
    normalizeAlphaNum(canonical),
  ]);

  const matchedRule = BANK_RULES.find(
    (r) =>
      normalizeAlphaNum(r.canonical) === normalizeAlphaNum(canonical) ||
      r.aliases.some((a) => normalizeAlphaNum(a) === normalizeAlphaNum(rawHint))
  );
  if (matchedRule) {
    matchedRule.aliases.forEach((a) => targetTokens.add(normalizeAlphaNum(a)));
  }

  // Prioritaskan kecocokan spesifik (misal BluBCA tidak tertukar dengan BCA biasa)
  const scored = pool
    .map((acc) => {
      const accCombined = normalizeAlphaNum(`${acc.name} ${acc.bank_name || ""}`);
      const accCanonical = detectCanonicalBankFromText(`${acc.name} ${acc.bank_name || ""}`);
      let score = 0;

      if (accCanonical && canonical && normalizeAlphaNum(accCanonical) === normalizeAlphaNum(canonical)) {
        score += 100;
      }
      for (const token of targetTokens) {
        if (!token || token.length < 3) continue;
        if (accCombined === token) score += 80;
        else if (accCombined.includes(token)) score += Math.min(50, token.length * 4);
        else if (token.includes(accCombined) && accCombined.length >= 3) score += 25;
      }
      return { acc, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored[0]?.acc;
}

/**
 * Cek apakah nama penerima pada bukti transfer cocok dengan nama pemilik akun (indikasi kuat transfer internal).
 */
export function isLikelySelfRecipient(
  recipientName?: string | null,
  ownerFullName?: string | null
): boolean {
  if (!recipientName || !ownerFullName) return false;
  const rTokens = recipientName
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);
  const oTokens = ownerFullName
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  if (rTokens.length === 0 || oTokens.length === 0) return false;
  const overlap = rTokens.filter((t) => oTokens.includes(t));
  return overlap.length >= Math.min(2, oTokens.length) || (oTokens.length === 1 && overlap.length === 1);
}
