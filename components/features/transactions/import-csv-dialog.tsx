"use client";

import React, { useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  X,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CheckSquare,
  Square,
  Sparkles,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { importTransactionsBulk } from "@/app/actions";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";
import type { BankAccountRow, TransactionRow } from "@/lib/supabase/types";

interface ImportCsvDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bankAccounts: BankAccountRow[];
  existingTransactions: TransactionRow[];
}

interface ParsedRow {
  id: string;
  date: string;
  name: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  notes: string;
  isDuplicate: boolean;
  selected: boolean;
}

function autoCategorize(name: string, type: "income" | "expense"): string {
  const s = name.toLowerCase();
  if (type === "income") {
    if (s.includes("gaji") || s.includes("salary") || s.includes("payroll")) return "salary";
    if (s.includes("dividen") || s.includes("bunga") || s.includes("interest")) return "investment";
    if (s.includes("bonus") || s.includes("cashback") || s.includes("refund")) return "gift";
    return "freelance";
  }
  if (
    s.includes("gofood") ||
    s.includes("grabfood") ||
    s.includes("kopi") ||
    s.includes("cafe") ||
    s.includes("resto") ||
    s.includes("warung") ||
    s.includes("penyetan") ||
    s.includes("makan") ||
    s.includes("starbucks") ||
    s.includes("mixue")
  ) {
    return "food";
  }
  if (
    s.includes("grab") ||
    s.includes("gojek") ||
    s.includes("bensin") ||
    s.includes("pertamina") ||
    s.includes("shell") ||
    s.includes("parkir") ||
    s.includes("tol") ||
    s.includes("kai") ||
    s.includes("mrt")
  ) {
    return "transport";
  }
  if (
    s.includes("shopee") ||
    s.includes("tokopedia") ||
    s.includes("lazada") ||
    s.includes("indomaret") ||
    s.includes("alfamart") ||
    s.includes("superindo") ||
    s.includes("belanja")
  ) {
    return "shopping";
  }
  if (
    s.includes("pln") ||
    s.includes("listrik") ||
    s.includes("pdam") ||
    s.includes("indihome") ||
    s.includes("biznet") ||
    s.includes("wifi") ||
    s.includes("pulsa") ||
    s.includes("telkomsel") ||
    s.includes("xl") ||
    s.includes("spaylater") ||
    s.includes("tagihan")
  ) {
    return "bills";
  }
  if (
    s.includes("netflix") ||
    s.includes("spotify") ||
    s.includes("youtube") ||
    s.includes("cinema") ||
    s.includes("xxi") ||
    s.includes("steam")
  ) {
    return "entertainment";
  }
  if (s.includes("apotek") || s.includes("rs ") || s.includes("klinik") || s.includes("halodoc")) {
    return "health";
  }
  return "other";
}

function parseDateValue(raw: string): string | null {
  const cleaned = raw.trim().replace(/^["']|["']$/g, "");
  if (!cleaned) return null;

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(cleaned)) {
    return cleaned.slice(0, 10);
  }
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = cleaned.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const month = dmy[2].padStart(2, "0");
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${year}-${month}-${day}`;
  }
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

function parseAmountValue(raw: string): number {
  const cleaned = raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/Rp\.?/gi, "")
    .replace(/\s+/g, "");
  if (!cleaned) return 0;

  const isNegative = cleaned.startsWith("-") || (cleaned.startsWith("(") && cleaned.endsWith(")"));
  const stripped = cleaned.replace(/[()+-]/g, "");

  // Handle Indonesian format 150.000,00 vs US format 150,000.00
  let normalized = stripped;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(stripped)) {
    normalized = stripped.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(stripped)) {
    normalized = stripped.replace(/,/g, "");
  } else {
    normalized = stripped.replace(/,/g, ".");
  }

  const num = Number(normalized);
  if (!Number.isFinite(num)) return 0;
  return isNegative ? -Math.abs(num) : Math.abs(num);
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function ImportCsvDialog({
  open,
  onOpenChange,
  bankAccounts,
  existingTransactions,
}: ImportCsvDialogProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedAccountId, setSelectedAccountId] = useState(bankAccounts[0]?.id || "");
  const [updateBalance, setUpdateBalance] = useState(false);
  const [fileName, setFileName] = useState<string>("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<number | null>(null);

  const existingKeys = useMemo(() => {
    const set = new Set<string>();
    existingTransactions.forEach((tx) => {
      set.add(`${tx.date}|${Math.round(tx.amount)}|${tx.name.toLowerCase().trim()}`);
    });
    return set;
  }, [existingTransactions]);

  const handleReset = () => {
    setFileName("");
    setRows([]);
    setParseError(null);
    setImportSuccess(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = (next: boolean) => {
    if (!next) handleReset();
    onOpenChange(next);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParseError(null);
    setImportSuccess(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const lines = text
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        setParseError("File CSV kosong atau tidak memiliki baris transaksi.");
        setRows([]);
        return;
      }

      const firstLine = lines[0];
      const delimiter = firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";
      const headers = splitCsvLine(firstLine, delimiter).map((h) => h.toLowerCase());

      // Auto-detect column indices (supports SavOr CSV, BCA, Mandiri, SeaBank, generic)
      const dateIdx = headers.findIndex((h) =>
        ["tanggal", "date", "tgl", "waktu", "posting date"].some((k) => h.includes(k))
      );
      const nameIdx = headers.findIndex((h) =>
        ["nama", "keterangan", "deskripsi", "description", "merchant", "uraian", "transaksi"].some((k) =>
          h.includes(k)
        )
      );
      const typeIdx = headers.findIndex((h) =>
        ["tipe", "type", "jenis", "dc", "db/cr", "mutasi"].some((k) => h.includes(k))
      );
      const amountIdx = headers.findIndex((h) =>
        ["nominal", "amount", "jumlah", "nilai"].some((k) => h.includes(k))
      );
      const debitIdx = headers.findIndex((h) => h.includes("debit") || h.includes("keluar"));
      const creditIdx = headers.findIndex((h) => h.includes("kredit") || h.includes("credit") || h.includes("masuk"));
      const noteIdx = headers.findIndex((h) => h.includes("catatan") || h.includes("note"));

      if (dateIdx === -1 || (amountIdx === -1 && debitIdx === -1 && creditIdx === -1)) {
        setParseError(
          "Kolom Tanggal atau Nominal tidak dikenali. Pastikan header CSV memuat Tanggal, Keterangan/Nama, dan Nominal (atau Debit/Kredit)."
        );
        setRows([]);
        return;
      }

      const parsed: ParsedRow[] = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = splitCsvLine(lines[i], delimiter);
        const date = parseDateValue(cols[dateIdx] || "");
        if (!date) continue;

        const name = (cols[nameIdx >= 0 ? nameIdx : 1] || "Transaksi Mutasi")
          .replace(/^["']|["']$/g, "")
          .trim();

        let amount = 0;
        let type: "income" | "expense" = "expense";

        if (debitIdx >= 0 || creditIdx >= 0) {
          const debitVal = debitIdx >= 0 ? Math.abs(parseAmountValue(cols[debitIdx] || "")) : 0;
          const creditVal = creditIdx >= 0 ? Math.abs(parseAmountValue(cols[creditIdx] || "")) : 0;
          if (creditVal > 0 && debitVal === 0) {
            amount = creditVal;
            type = "income";
          } else if (debitVal > 0) {
            amount = debitVal;
            type = "expense";
          }
        } else if (amountIdx >= 0) {
          const rawNum = parseAmountValue(cols[amountIdx] || "");
          amount = Math.abs(rawNum);
          const typeStr = typeIdx >= 0 ? (cols[typeIdx] || "").toLowerCase() : "";
          if (
            typeStr.includes("masuk") ||
            typeStr.includes("income") ||
            typeStr.includes("cr") ||
            typeStr.includes("kredit") ||
            (typeIdx === -1 && rawNum > 0 && (cols[amountIdx] || "").includes("+"))
          ) {
            type = "income";
          } else if (
            typeStr.includes("keluar") ||
            typeStr.includes("expense") ||
            typeStr.includes("db") ||
            typeStr.includes("debit") ||
            rawNum < 0
          ) {
            type = "expense";
          }
        }

        if (amount <= 0) continue;

        const notes = noteIdx >= 0 ? (cols[noteIdx] || "").replace(/^["']|["']$/g, "").trim() : "";
        const dedupKey = `${date}|${Math.round(amount)}|${name.toLowerCase()}`;
        const isDuplicate = existingKeys.has(dedupKey);

        parsed.push({
          id: `${i}-${date}-${amount}`,
          date,
          name,
          amount: Math.round(amount),
          type,
          category: autoCategorize(name, type),
          notes,
          isDuplicate,
          selected: !isDuplicate,
        });
      }

      if (parsed.length === 0) {
        setParseError("Tidak ada baris transaksi valid yang dapat dibaca dari file ini.");
        setRows([]);
        return;
      }

      setRows(parsed);
    } catch {
      setParseError("Gagal membaca file CSV. Pastikan file berformat teks CSV UTF-8.");
    }
  };

  const selectedRows = useMemo(() => rows.filter((r) => r.selected), [rows]);
  const duplicateCount = useMemo(() => rows.filter((r) => r.isDuplicate).length, [rows]);

  const toggleRow = (id: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)));
  };

  const handleImport = async () => {
    if (!selectedAccountId || selectedRows.length === 0) return;
    triggerHaptic("light");
    setImporting(true);
    setParseError(null);

    const res = await importTransactionsBulk({
      bank_account_id: selectedAccountId,
      updateBalance,
      items: selectedRows.map((r) => ({
        name: r.name,
        amount: r.amount,
        type: r.type,
        category: r.category,
        date: r.date,
        notes: r.notes || `Impor CSV (${fileName})`,
      })),
    });

    setImporting(false);
    if (!res.success) {
      setParseError(res.error || "Gagal mengimpor transaksi.");
      return;
    }

    triggerHaptic("selection");
    setImportSuccess(res.importedCount || selectedRows.length);
    router.refresh();

    setTimeout(() => {
      handleClose(false);
    }, 1500);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        showHandle
        hideClose
        className="sm:max-w-[580px] p-0 overflow-hidden bg-[var(--surface-card)] border border-[var(--card-border)] rounded-t-[32px] sm:rounded-[36px] shadow-2xl flex flex-col max-h-[88svh]"
      >
        {/* Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-3.5 border-b border-[var(--card-border)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <TactileIconBadge variant="cyan" size="md" shape="squircle">
              <FileSpreadsheet className="w-5 h-5" />
            </TactileIconBadge>
            <div className="min-w-0">
              <DialogTitle className="text-[17px] sm:text-lg font-extrabold tracking-tight text-[var(--foreground)]">
                Import Mutasi CSV
              </DialogTitle>
              <DialogDescription className="text-xs text-[var(--text-secondary)]">
                Impor mutasi bank otomatis
              </DialogDescription>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleClose(false)}
            aria-label="Tutup import CSV"
            className="w-8 h-8 rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--foreground)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-thin">
          {importSuccess !== null ? (
            <div className="py-10 flex flex-col items-center text-center gap-3">
              <div className="w-16 h-16 rounded-full bg-[#D8F5A2] dark:bg-[#1B3610] text-[#166534] dark:text-[#D8F5A2] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="text-base font-extrabold text-[var(--foreground)]">
                {importSuccess} Transaksi Berhasil Diimpor
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Riwayat transaksi Anda sudah diperbarui.
              </p>
            </div>
          ) : (
            <>
              {/* Account Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[var(--foreground)]">
                  Rekening Tujuan
                </label>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {bankAccounts.map((acc) => {
                    const active = selectedAccountId === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccountId(acc.id)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer border shrink-0",
                          active
                            ? "bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] border-[var(--brand-dark)]"
                            : "bg-[var(--surface-inset)] text-[var(--text-secondary)] border-[var(--card-border)] hover:text-[var(--foreground)]"
                        )}
                      >
                        {acc.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* File Dropzone */}
              <div className="rounded-[24px] border-2 border-dashed border-[var(--card-border)] bg-[var(--surface-inset)] p-5 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex flex-col items-center gap-2">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--surface-card)] border border-[var(--card-border)] flex items-center justify-center text-[#E85024]">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[var(--foreground)]">
                    {fileName ? fileName : "Pilih file mutasi CSV (.csv)"}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] max-w-xs">
                    Mendukung kolom Tanggal, Keterangan/Nama, dan Nominal atau Debit/Kredit (BCA, Mandiri, SeaBank, GoPay, SavOr CSV).
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1 px-4 py-2 rounded-full bg-[var(--brand-dark)] text-[var(--brand-dark-foreground)] text-xs font-bold hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                  >
                    {fileName ? "Ganti File CSV" : "Pilih File CSV"}
                  </button>
                </div>
              </div>

              {parseError && (
                <div className="rounded-2xl bg-[#FFE8E0] dark:bg-[#3D1C14]/70 border border-[#F8C8B8] dark:border-orange-900/50 px-3.5 py-2.5 text-xs font-semibold text-[#C23B16] dark:text-[#FFA88C] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Preview List */}
              {rows.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--foreground)]">
                      <Sparkles className="w-3.5 h-3.5 text-[#E85024]" />
                      <span>
                        Pratinjau ({selectedRows.length}/{rows.length} dipilih)
                      </span>
                    </div>
                    {duplicateCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF8DC] dark:bg-[#3D2E0A] text-[#713F12] dark:text-[#FDE68A] text-[10px] font-bold">
                        {duplicateCount} duplikat dilewati
                      </span>
                    )}
                  </div>

                  {/* Optional Balance Sync Toggle */}
                  <label className="flex items-center gap-2.5 rounded-2xl bg-[var(--surface-inset)] border border-[var(--card-border)] px-3.5 py-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={updateBalance}
                      onChange={(e) => setUpdateBalance(e.target.checked)}
                      className="rounded accent-[#E85024] w-4 h-4"
                    />
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Sesuaikan saldo rekening otomatis (matikan jika saldo saat ini sudah sesuai mutasi)
                    </span>
                  </label>

                  <div className="max-h-[230px] overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                    {rows.map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => toggleRow(row.id)}
                        className={cn(
                          "w-full text-left flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border transition-all cursor-pointer",
                          row.selected
                            ? "bg-[var(--surface-inset)] border-[var(--card-border)]"
                            : "bg-transparent border-transparent opacity-55"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {row.selected ? (
                            <CheckSquare className="w-4 h-4 text-[#E85024] shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--foreground)] truncate">
                              {row.name}
                            </p>
                            <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-secondary)] mt-0.5">
                              <span>{formatDate(row.date, "dd MMM yyyy")}</span>
                              <span>•</span>
                              <span className="capitalize">{row.category}</span>
                              {row.isDuplicate && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold">
                                  Duplikat
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "text-xs font-black tabular-nums whitespace-nowrap shrink-0",
                            row.type === "income"
                              ? "text-[#166534] dark:text-[#D8F5A2]"
                              : "text-[var(--foreground)]"
                          )}
                        >
                          {row.type === "income" ? "+" : "-"}
                          {formatCurrency(row.amount)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {importSuccess === null && (
          <div className="px-5 py-3.5 pb-6 sm:pb-4 border-t border-[var(--card-border)] bg-[var(--surface-card)] flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="h-11 px-4 rounded-full bg-[var(--surface-inset)] border border-[var(--card-border)] text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleImport}
              disabled={importing || selectedRows.length === 0 || !selectedAccountId}
              className="h-11 px-5 rounded-full bg-[#E85024] hover:bg-[#D44319] text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-40"
            >
              {importing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengimpor...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Impor {selectedRows.length} Transaksi</span>
                </>
              )}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
