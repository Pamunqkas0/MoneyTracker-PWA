import { redirect } from "next/navigation";
import { AuthForm } from "@/components/features/auth/auth-form";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Login | MoneyTracker",
};

interface LoginPageProps {
  searchParams: Promise<{
    mode?: string;
    code?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  let exchangeError: string | undefined;
  if (params.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) {
      exchangeError = "Link reset password tidak valid atau sudah kedaluwarsa. Silakan minta link baru.";
    }
  }

  const isResetMode = params.mode === "reset-password" || Boolean(params.code);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user && !isResetMode) {
    redirect("/dashboard");
  }

  const initialMode = exchangeError
    ? "forgot"
    : isResetMode
      ? "reset-password"
      : "login";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg-warm)] px-4 py-8 sm:py-10">
      <div className="relative z-10 w-full max-w-md">
        <AuthForm initialMode={initialMode} initialError={exchangeError} />
      </div>
    </main>
  );
}
