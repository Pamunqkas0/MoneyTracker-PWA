-- Split Bill & Catatan Piutang / Utang (Debt & Receivables Tracker)
create table if not exists public.debts_receivables (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('receivable', 'debt')),
  person_name text not null,
  title text not null,
  total_bill_amount numeric(15, 2),
  amount numeric(15, 2) not null check (amount > 0),
  paid_amount numeric(15, 2) not null default 0 check (paid_amount >= 0),
  status text not null default 'open' check (status in ('open', 'settled')),
  due_date text,
  notes text,
  created_at timestamptz not null default now(),
  settled_at timestamptz
);

create index if not exists idx_debts_receivables_user_status
  on public.debts_receivables (user_id, status, created_at desc);

alter table public.debts_receivables enable row level security;

drop policy if exists "debts_receivables_own_all" on public.debts_receivables;
create policy "debts_receivables_own_all" on public.debts_receivables
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
