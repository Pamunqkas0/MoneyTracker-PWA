"use client";

import { useState } from "react";
import { Tags, Pencil, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AnimatedEmoji } from "@/components/ui/animated-emoji";
import { cn } from "@/lib/utils";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { loadFluentEmojiKeys } from "@/lib/emoji-keys";
import { updateCategory, deleteCategory } from "@/app/actions";
import type { CategoryRow } from "@/lib/supabase/types";

interface CategorySettingsCardProps {
  categories: CategoryRow[];
}

export function CategorySettingsCard({ categories }: CategorySettingsCardProps) {
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [visibleEmojiCount, setVisibleEmojiCount] = useState(60);
  const [emojiOptions, setEmojiOptions] = useState<string[]>([]);

  // Form states
  const [editName, setEditName] = useState("");
  const [editEmoji, setEditEmoji] = useState("");
  const [editColor, setEditColor] = useState("");

  const userCategories = categories.filter((c) => !c.is_system);

  const handleEditClick = (category: CategoryRow) => {
    setEditingCategory(category);
    setEditName(category.name);
    setEditEmoji(category.emoji);
    setEditColor(category.color || "#10b981"); // Default emerald
    setErrorMsg("");
    setVisibleEmojiCount(60); // Reset count
    setIsEditDialogOpen(true);
    if (emojiOptions.length === 0) {
      void loadFluentEmojiKeys().then(setEmojiOptions);
    }
  };

  const handleEmojiScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop <= clientHeight + 50) {
      setVisibleEmojiCount((prev) => Math.min(prev + 60, emojiOptions.length));
    }
  };

  const handleSaveEdit = async () => {
    if (!editingCategory) return;
    
    setErrorMsg("");

    if (!editName.trim()) {
      setErrorMsg("Nama kategori tidak boleh kosong");
      return;
    }

    if (!editEmoji.trim()) {
      setErrorMsg("Emoji tidak boleh kosong");
      return;
    }

    setIsLoading(true);
    try {
      const result = await updateCategory(editingCategory.id, {
        name: editName,
        emoji: editEmoji,
        color: editColor,
      });

      if (result.success) {
        setIsEditDialogOpen(false);
        setSuccessMsg("Kategori berhasil diperbarui");
        setTimeout(() => setSuccessMsg(""), 3000);
      } else {
        setErrorMsg(result.error || "Gagal memperbarui kategori");
      }
    } catch {
      setErrorMsg("Terjadi kesalahan sistem");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (category: CategoryRow) => {
    if (!confirm(`Hapus kategori "${category.name}"?`)) return;

    setIsLoading(true);
    try {
      const result = await deleteCategory(category.id);
      if (result.success) {
        setSuccessMsg("Kategori berhasil dihapus");
        setTimeout(() => setSuccessMsg(""), 3000);
      } else {
        alert(result.error || "Gagal menghapus kategori");
      }
    } catch {
      alert("Terjadi kesalahan saat menghapus");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 md:p-6 border border-black/[0.03] dark:border-slate-800 shadow-xs flex flex-col gap-4 transition-colors">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TactileIconBadge size="sm" variant="yellow">
              <Tags className="h-5 w-5 stroke-[2.2]" />
            </TactileIconBadge>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#18181B] dark:text-slate-100">
                Kelola Kategori Kustom
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                Ubah atau hapus kategori kustom
              </p>
            </div>
          </div>
          {userCategories.length > 0 && (
            <span className="shrink-0 rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-bold tabular-nums text-[var(--muted-foreground)]">
              {userCategories.length}
            </span>
          )}
        </div>

        <div className="pt-1 space-y-3">
          {successMsg && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/60 dark:border-emerald-800/60 p-3 text-emerald-800 dark:text-emerald-300 text-xs font-bold text-center">
              {successMsg}
            </div>
          )}

          {userCategories.length === 0 ? (
            <div className="text-center py-6 text-stone-400 dark:text-slate-500 bg-surface-muted/30 dark:bg-slate-800/40 rounded-2xl border border-dashed border-stone-200 dark:border-slate-800 p-4">
              <Tags className="h-7 w-7 mx-auto mb-1.5 opacity-30 text-stone-600 dark:text-slate-400" />
              <p className="text-xs font-medium">Belum ada kategori kustom tambahan</p>
            </div>
          ) : (
            <div className="relative">
              <div className="max-h-[340px] sm:max-h-[380px] overflow-y-auto scrollbar-thin overscroll-contain pr-1 pb-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {userCategories.map((category) => (
                    <div
                      key={category.id}
                      className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-surface-muted/40 dark:bg-slate-800/60 hover:bg-surface-muted/70 dark:hover:bg-slate-800 transition-all border border-black/[0.02] dark:border-white/[0.04]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-700 shadow-2xs">
                          <AnimatedEmoji emoji={category.emoji} size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-[#18181B] dark:text-slate-100 truncate leading-tight">
                            {category.name}
                          </h4>
                          <span
                            className={cn(
                              "text-[9px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 uppercase tracking-wider",
                              category.type === "income"
                                ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                                : "bg-[#FDD5C1] dark:bg-rose-950/60 text-rose-950 dark:text-rose-200"
                            )}
                          >
                            {category.type === "income" ? "Pemasukan" : "Pengeluaran"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-slate-700 transition-all cursor-pointer"
                          onClick={() => handleEditClick(category)}
                          disabled={isLoading}
                          title="Edit Kategori"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all cursor-pointer"
                          onClick={() => handleDelete(category)}
                          disabled={isLoading}
                          title="Hapus Kategori"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {userCategories.length > 5 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white dark:from-slate-900 to-transparent rounded-b-2xl"
                />
              )}
            </div>
          )}
        </div>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent showHandle className="p-0 overflow-hidden rounded-t-[32px] sm:rounded-[36px] transition-all duration-200 max-w-md bg-white dark:bg-slate-900 border border-black/[0.04] dark:border-slate-800 shadow-2xl">
          <DialogHeader className="p-6 pb-3 border-b border-black/[0.04] dark:border-slate-800 text-left">
            <div className="flex items-center gap-3">
              <TactileIconBadge size="md" variant="yellow">
                <Tags className="h-5 w-5 stroke-[2.2]" />
              </TactileIconBadge>
              <div>
                <DialogTitle className="text-base font-bold text-[#18181B] dark:text-slate-100">
                  Edit Kategori
                </DialogTitle>
                <DialogDescription className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                  Perbarui nama dan emoji kategori kustom Anda
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="px-6 pt-4 pb-0 overflow-y-auto max-h-[70vh] sm:max-h-[500px]">
            <div className="space-y-4 pb-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name" className="text-xs font-bold text-stone-700 dark:text-slate-300">Nama Kategori</Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Mis. Makan Malam"
                  className="rounded-2xl h-11 text-xs font-bold bg-surface-muted/60 dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-[#18181B] dark:text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-stone-700 dark:text-slate-300">Pilih Emoji</Label>
                <div
                  className="grid grid-cols-6 gap-2 max-h-[160px] overflow-y-auto p-1 bg-surface-muted/40 dark:bg-slate-800/60 rounded-2xl border border-black/[0.02] dark:border-slate-700"
                  onScroll={handleEmojiScroll}
                >
                  {emojiOptions.slice(0, visibleEmojiCount).map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setEditEmoji(emoji)}
                      className={cn(
                        "flex h-10 items-center justify-center rounded-xl border text-base transition-all cursor-pointer",
                        editEmoji === emoji
                          ? "border-[#E85024] bg-orange-50 dark:bg-orange-950/40 shadow-2xs scale-105"
                          : "border-black/[0.04] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-stone-50 dark:hover:bg-slate-700"
                      )}
                    >
                      <AnimatedEmoji emoji={emoji} size={22} />
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <div className="text-rose-700 dark:text-rose-300 text-xs font-bold bg-rose-50 dark:bg-rose-950/50 p-3 rounded-2xl text-center border border-rose-200 dark:border-rose-900/50">
                  {errorMsg}
                </div>
              )}
            </div>
          </div>

          <div className="sticky bottom-0 left-0 right-0 p-6 pt-3 bg-white dark:bg-slate-900 border-t border-black/[0.04] dark:border-slate-800 flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
              disabled={isLoading}
              className="flex-1 rounded-full h-11 font-bold text-xs cursor-pointer border-stone-200 dark:border-slate-700"
            >
              Batal
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={isLoading}
              className="flex-1 rounded-full h-11 font-bold text-xs bg-[#E85024] hover:bg-[#d44319] text-white shadow-xs cursor-pointer"
            >
              {isLoading && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Simpan Perubahan
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
