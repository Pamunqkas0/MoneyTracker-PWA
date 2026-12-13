"use client";

import { useActionState, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  PiggyBank,
  UserPlus,
} from "lucide-react";
import {
  requestPasswordResetAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
  type AuthFormState,
} from "@/lib/auth/actions";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register" | "forgot" | "reset-password";

const initialState: AuthFormState = {};

export function AuthForm({
  initialMode = "login",
  initialError,
}: {
  initialMode?: AuthMode;
  initialError?: string;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [loginState, loginAction, loginPending] = useActionState(signInAction, initialState);
  const [registerState, registerAction, registerPending] = useActionState(signUpAction, initialState);
  const [forgotState, forgotAction, forgotPending] = useActionState(
    requestPasswordResetAction,
    initialState
  );
  const [resetState, resetAction, resetPending] = useActionState(
    updatePasswordAction,
    initialState
  );

  const [passkeyPending, setPasskeyPending] = useState(false);
  const [passkeyMessage, setPasskeyMessage] = useState<AuthFormState>({});
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) {
      setMode("reset-password");
    }
  }, []);

  useEffect(() => {
    if (resetState.success) {
      const timer = window.setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1200);
      return () => window.clearTimeout(timer);
    }
  }, [resetState.success]);

  const state =
    mode === "login"
      ? loginState
      : mode === "register"
        ? registerState
        : mode === "forgot"
          ? forgotState
          : resetState;
  const pending =
    mode === "login"
      ? loginPending
      : mode === "register"
        ? registerPending
        : mode === "forgot"
          ? forgotPending
          : resetPending;

  const supportsPasskey =
    typeof window !== "undefined" &&
    window.isSecureContext &&
    typeof window.PublicKeyCredential !== "undefined";

  const handlePasskeyLogin = async () => {
    setPasskeyPending(true);
    setPasskeyMessage({});

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPasskey();

    if (error) {
      setPasskeyMessage({ error: error.message });
      setPasskeyPending(false);
      return;
    }

    window.location.href = "/dashboard";
  };

  const titleText =
    mode === "login"
      ? "Hai, balik lagi?"
      : mode === "register"
        ? "Mulai atur uangmu"
        : mode === "forgot"
          ? "Lupa password?"
          : "Buat password baru";

  const descriptionText =
    mode === "login"
      ? "Yuk, cek kondisi keuanganmu."
      : mode === "register"
        ? "Bikin akun, lalu catat transaksi pertamamu."
        : mode === "forgot"
          ? "Masukkan email akunmu untuk menerima link atur ulang password."
          : "Masukkan password baru tanpa perlu mengingat password lama.";

  const hasTypedConfirm = confirmPassword.length > 0;
  const passwordsMatch = newPassword.length >= 6 && newPassword === confirmPassword;
  const passwordsMismatch = hasTypedConfirm && newPassword !== confirmPassword;

  return (
    <Card className="relative overflow-hidden w-full max-w-md rounded-[32px] border-black/[0.04] bg-white/95 shadow-xl shadow-stone-900/10 dark:border-slate-800 dark:bg-slate-900/95">
      {/* Integrated editorial corner illustration behind header */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-7 -top-7 z-0 h-44 w-44 sm:h-48 sm:w-48 rounded-full overflow-hidden bg-[#F5F1E8] dark:bg-[#232938] ring-1 ring-black/[0.04] dark:ring-white/[0.06]"
      >
        <img
          src="/illustrations/welcome-savor.webp"
          alt=""
          width={256}
          height={256}
          loading="eager"
          decoding="async"
          className="h-full w-full object-contain scale-95 translate-y-3 -translate-x-2 mix-blend-multiply dark:mix-blend-normal dark:opacity-90"
        />
      </div>

      <CardHeader className="relative z-10 space-y-5 p-6 pb-0 sm:p-8 sm:pb-0">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF7A45] to-[#E85024] text-white shadow-md shadow-brand-orange/20">
            <PiggyBank className="h-5 w-5" />
          </div>
          <span className="text-xl font-black tracking-tight text-[#1A1A1A] dark:text-white">
            Sav<span className="text-brand-orange">O</span>r
          </span>
        </div>
        <div className="pr-24 sm:pr-28">
          <CardTitle className="text-2xl font-black tracking-tight">{titleText}</CardTitle>
          <CardDescription className="mt-1 text-sm">{descriptionText}</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="relative z-10 space-y-5 p-6 pt-5 sm:p-8 sm:pt-6">
        {(mode === "login" || mode === "register") && (
          <div className="grid grid-cols-2 rounded-2xl border border-black/[0.04] bg-surface-muted/70 p-1 dark:border-slate-700 dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={cn(
                "rounded-xl px-3 py-2 text-sm font-bold transition-all cursor-pointer",
                mode === "login"
                  ? "bg-white text-[#18181B] shadow-sm dark:bg-slate-700 dark:text-white"
                  : "text-stone-500 hover:text-stone-800 dark:text-slate-400 dark:hover:text-white"
              )}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={cn(
                "rounded-xl px-3 py-2 text-sm font-bold transition-all cursor-pointer",
                mode === "register"
                  ? "bg-white text-[#18181B] shadow-sm dark:bg-slate-700 dark:text-white"
                  : "text-stone-500 hover:text-stone-800 dark:text-slate-400 dark:hover:text-white"
              )}
            >
              Daftar
            </button>
          </div>
        )}

        {(mode === "forgot" || mode === "reset-password") && (
          <button
            type="button"
            onClick={() => setMode("login")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke halaman masuk</span>
          </button>
        )}

        {mode === "forgot" ? (
          <form action={forgotAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">Email</Label>
              <Input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="nama@email.com"
                className="rounded-2xl bg-[#FAF8F5] focus:border-brand-orange focus:ring-brand-orange/30 dark:bg-slate-800/70"
              />
            </div>

            {(initialError || state.error) && (
              <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600">
                {state.error || initialError}
              </p>
            )}
            {state.success && (
              <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                {state.success}
              </p>
            )}

            <Button
              type="submit"
              className="h-12 w-full rounded-2xl bg-gradient-to-r from-[#FF7A45] to-[#E85024] text-sm font-extrabold text-white shadow-md shadow-brand-orange/20 hover:from-[#f66d3b] hover:to-[#d9431c] focus-visible:ring-brand-orange cursor-pointer"
              disabled={pending}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              Kirim Link Reset Password
            </Button>
          </form>
        ) : mode === "reset-password" ? (
          <form action={resetAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-new-password">Password Baru</Label>
              <div className="relative">
                <Input
                  id="reset-new-password"
                  name="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 karakter"
                  className="rounded-2xl bg-[#FAF8F5] pr-10 focus:border-brand-orange focus:ring-brand-orange/30 dark:bg-slate-800/70"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? "Sembunyikan password" : "Lihat password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reset-confirm-password">Konfirmasi Password Baru</Label>
              <div className="relative">
                <Input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className={cn(
                    "rounded-2xl bg-[#FAF8F5] pr-10 focus:border-brand-orange focus:ring-brand-orange/30 dark:bg-slate-800/70",
                    passwordsMismatch && "border-rose-500/60"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? "Sembunyikan konfirmasi" : "Lihat konfirmasi"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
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
                    <span>Password cocok.</span>
                  </>
                ) : passwordsMismatch ? (
                  <span>Konfirmasi password belum sama.</span>
                ) : (
                  <span>Password minimal 6 karakter.</span>
                )}
              </p>
            )}

            {state.error && (
              <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600">
                {state.error}
              </p>
            )}
            {state.success && (
              <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                {state.success} Mengalihkan ke dashboard...
              </p>
            )}

            <Button
              type="submit"
              className="h-12 w-full rounded-2xl bg-gradient-to-r from-[#FF7A45] to-[#E85024] text-sm font-extrabold text-white shadow-md shadow-brand-orange/20 hover:from-[#f66d3b] hover:to-[#d9431c] focus-visible:ring-brand-orange cursor-pointer"
              disabled={pending || passwordsMismatch}
            >
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              Simpan Password Baru
            </Button>
          </form>
        ) : (
          <form action={mode === "login" ? loginAction : registerAction} className="space-y-4">
            {mode === "login" && (
              <div className="space-y-3">
                <Button
                  type="button"
                  className="h-11 w-full rounded-2xl border border-stone-200 bg-surface-muted/60 text-[#18181B] shadow-sm hover:bg-surface-muted dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  disabled={!supportsPasskey || passkeyPending}
                  onClick={() => void handlePasskeyLogin()}
                >
                  {passkeyPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Fingerprint className="h-4 w-4" />
                  )}
                  Masuk pakai Face ID
                </Button>
                <p className="text-center text-xs leading-relaxed text-stone-500 dark:text-slate-400">
                  Belum pakai passkey? Masuk dengan email dan password.
                </p>
                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[var(--card-border)]/60" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-2 text-[11px] text-stone-400 dark:bg-slate-900 dark:text-slate-500">
                      atau pakai password
                    </span>
                  </div>
                </div>
              </div>
            )}

            {mode === "register" && (
              <div className="space-y-1.5">
                <Label htmlFor="name">Nama</Label>
                <Input
                  id="name"
                  name="name"
                  autoComplete="name"
                  placeholder="Nama kamu"
                  className="rounded-2xl bg-[#FAF8F5] focus:border-brand-orange focus:ring-brand-orange/30 dark:bg-slate-800/70"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                className="rounded-2xl bg-[#FAF8F5] focus:border-brand-orange focus:ring-brand-orange/30 dark:bg-slate-800/70"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="text-xs font-semibold text-[#E85024] hover:underline cursor-pointer"
                  >
                    Lupa password?
                  </button>
                )}
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder="Min. 6 karakter"
                className="rounded-2xl bg-[#FAF8F5] focus:border-brand-orange focus:ring-brand-orange/30 dark:bg-slate-800/70"
              />
            </div>

            {(passkeyMessage.error || state.error) && (
              <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600">
                {passkeyMessage.error || state.error}
              </p>
            )}
            {(passkeyMessage.success || state.success) && (
              <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-700">
                {passkeyMessage.success || state.success}
              </p>
            )}

            <Button
              type="submit"
              className="h-12 w-full rounded-2xl bg-gradient-to-r from-[#FF7A45] to-[#E85024] text-sm font-extrabold text-white shadow-md shadow-brand-orange/20 hover:from-[#f66d3b] hover:to-[#d9431c] focus-visible:ring-brand-orange"
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "login" ? (
                <LogIn className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              {mode === "login" ? "Masuk" : "Buat Akun"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
