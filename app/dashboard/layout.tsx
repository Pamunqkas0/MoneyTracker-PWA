import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getAuthUser, getAvailableTransactionCategories, getBankAccounts } from "@/lib/supabase/queries";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser();

  if (!user) {
    redirect("/login");
  }

  const [bankAccounts, availableCategories] = await Promise.all([
    getBankAccounts(),
    getAvailableTransactionCategories(),
  ]);

  return (
    <DashboardShell userId={user.id} bankAccounts={bankAccounts} availableCategories={availableCategories}>
      {children}
    </DashboardShell>
  );
}
