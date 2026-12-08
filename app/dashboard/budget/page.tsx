import { getAuthUser, getAvailableTransactionCategories, getBankAccounts, getBudgetItems, getSavingsGoals } from "@/lib/supabase/queries";
import { BudgetClient } from "@/components/features/budget/budget-client";

export const metadata = {
  title: "Savings & Anggaran | MoneyTracker",
};

interface BudgetPageProps {
  searchParams: Promise<{
    month?: string;
    year?: string;
  }>;
}

export default async function BudgetPage({ searchParams }: BudgetPageProps) {
  const user = await getAuthUser();
  const username = user?.email?.split("@")[0] || "Pengguna";
  const name = String(user?.user_metadata?.full_name ?? "").trim() || username;

  // Ambil parameter bulan dan tahun dari URL (jika tidak ada, gunakan bulan & tahun saat ini)
  const params = await searchParams;
  const currentDate = new Date();

  const selectedMonth = params.month ? parseInt(params.month, 10) : currentDate.getMonth();
  const selectedYear = params.year ? parseInt(params.year, 10) : currentDate.getFullYear();

  // Ambil budget items, available categories, bank accounts, dan savings goals secara paralel
  const [budgetItems, availableCategories, savingsGoals, bankAccounts] = await Promise.all([
    getBudgetItems(selectedMonth, selectedYear),
    getAvailableTransactionCategories(),
    getSavingsGoals(),
    getBankAccounts(),
  ]);

  return (
    <BudgetClient
      name={name}
      username={username}
      initialBudgets={budgetItems}
      availableCategories={availableCategories}
      bankAccounts={bankAccounts}
      savingsGoals={savingsGoals}
      currentMonth={selectedMonth}
      currentYear={selectedYear}
    />
  );
}
