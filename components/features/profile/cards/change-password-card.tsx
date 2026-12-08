"use client";

import { useActionState, useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Mail } from "lucide-react";
import {
  requestPasswordResetAction,
  updatePasswordAction,
  type AuthFormState,
} from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TactileIconBadge } from "@/components/ui/tactile-icon-badge";
import { cn } from "@/lib/utils";

const initialState: AuthFormState = {};

export function ChangePasswordCard({ userEmail }: { userEmail: string }) {
  const [state, formAction, isPending] = useActionState(updatePasswordAction, initialState);
  const [resetState, resetAction, isResetPending] = useActionState(
    requestPasswordResetAction,
    initialState
  );

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (state.success) {
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [state.success]);

  const hasTypedConfirm = confirmPassword.length > 0;
  const passwordsMatch = newPassword.length >= 6 && newPassword === confirmPassword;
  const passwordsMismatch = hasTypedConfirm && newPassword !== confirmPassword;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[32px] p-5 sm:p-6 border border-black/[0.04] dark:border-white/[0.06] shadow-xs flex flex-col gap-4 transition-colors">
      <div className="flex items-start gap-3">
        <TactileIconBadge size="sm" variant="peach">
          <KeyRound className="h-4 w-4 stroke-[2.2]" />
        </TactileIconBadge>
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-[#18181B] dark:text-slate-100">
            Atur Ulang Password Login
          </h3>
          <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            Buat password baru tanpa perlu mengingat password lama (tersedia karena sesi Anda terverifikasi).
          </p>
        </div>
      </div>

      <form action={formAction} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <Label
              htmlFor="profile-new-password"
              className="text-xs font-semibold text-stone-700 dark:text-slate-300"
            >
              Password Baru
            </Label>
            <div className="relative">
              <Input
                id="profile-new-password"
                name="newPassword"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Min. 6 karakter"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                className="h-11 rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/70 pr-10 border-black/[0.06] dark:border-slate-700"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? "Sembunyikan password baru" : "Lihat password baru"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-slate-200 p-1 cursor-pointer"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="profile-confirm-password"
              className="text-xs font-semibold text-stone-700 dark:text-slate-300"
            >
              Konfirmasi Password Baru
            </Label>
            <div className="relative">
              <Input
                id="profile-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Ulangi password baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                className={cn(
                  "h-11 rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/70 pr-10 border-black/[0.06] dark:border-slate-700",
                  passwordsMismatch && "border-rose-500/60 focus-visible:ring-rose-500/30"
                )}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? "Sembunyikan konfirmasi password"
                    : "Lihat konfirmasi password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-slate-200 p-1 cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {hasTypedConfirm && (
          <p
            className={cn(
              "text-xs font-medium flex items-center gap-1.5",
              passwordsMatch
                ? "text-emerald-600 dark:text-emerald-400"
                : passwordsMismatch
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-stone-500 dark:text-slate-400"
            )}
          >
            {passwordsMatch ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Password cocok dan siap disimpan.</span>
              </>
            ) : passwordsMismatch ? (
              <span>Konfirmasi password belum sama.</span>
            ) : (
              <span>Password minimal 6 karakter.</span>
            )}
          </p>
        )}

        {state.error && (
          <p className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {state.error}
          </p>
        )}
        {state.success && (
          <p className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {state.success}
          </p>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <Button
            type="submit"
            disabled={isPending || passwordsMismatch}
            className="h-11 px-6 rounded-full bg-[#C93D14] hover:bg-[#B2330E] text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer transition-all active:scale-95"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                <span>Menyimpan...</span>
              </>
            ) : (
              "Simpan Password Baru"
            )}
          </Button>
        </div>
      </form>

      {userEmail && (
        <div className="pt-2 border-t border-black/[0.04] dark:border-slate-800 flex flex-col gap-2">
          <form action={resetAction} className="flex items-center justify-between gap-2 flex-wrap">
            <input type="hidden" name="email" value={userEmail} />
            <span className="text-[11px] text-stone-400 dark:text-slate-500">
              Ingin atur ulang lewat email?
            </span>
            <button
              type="submit"
              disabled={isResetPending}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E85024] hover:underline disabled:opacity-50 cursor-pointer"
            >
              {isResetPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Mail className="h-3.5 w-3.5" />
              )}
              <span>Kirim link reset ke email</span>
            </button>
          </form>

          {resetState.error && (
            <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {resetState.error}
            </p>
          )}
          {resetState.success && (
            <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              {resetState.success}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
