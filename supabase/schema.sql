-- ============================================================================
-- Zaky House Planner - Supabase PostgreSQL Schema & RLS Policies
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Households (Rumah Tangga)
CREATE TABLE IF NOT EXISTS public.households (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Keluarga Kami',
  monthly_food_budget NUMERIC(12,0) NOT NULL DEFAULT 1500000,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Profiles (Anggota Keluarga: super_admin atau member)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'member')) DEFAULT 'member',
  is_active BOOLEAN NOT NULL DEFAULT true,
  avatar_label TEXT NOT NULL DEFAULT 'Anggota',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Budget Categories (Pos Pengeluaran / Amplop Anggaran)
CREATE TABLE IF NOT EXISTS public.budget_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  group_type TEXT NOT NULL CHECK (group_type IN ('fixed_bill', 'living', 'sinking_fund')),
  icon TEXT NOT NULL DEFAULT 'wallet',
  color TEXT NOT NULL DEFAULT '#2F6B4F',
  monthly_limit NUMERIC(12,0) NOT NULL DEFAULT 0,
  due_day INTEGER CHECK (due_day IS NULL OR (due_day BETWEEN 1 AND 31)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3b. Financial Accounts (Rekening Bank, Tunai, E-Wallet & Saldo)
CREATE TABLE IF NOT EXISTS public.financial_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('cash', 'bank', 'ewallet', 'savings')) DEFAULT 'bank',
  account_number TEXT,
  balance NUMERIC(14,0) NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  color TEXT NOT NULL DEFAULT '#3D6B52',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Transactions (Pemasukan & Pengeluaran)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.budget_categories(id) ON DELETE SET NULL,
  account_id UUID REFERENCES public.financial_accounts(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount NUMERIC(12,0) NOT NULL CHECK (amount > 0),
  title TEXT NOT NULL,
  notes TEXT,
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL DEFAULT 'Anggota',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Bill Payments (Status Pelunasan Tagihan Tetap Bulanan)
CREATE TABLE IF NOT EXISTS public.bill_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.budget_categories(id) ON DELETE CASCADE,
  month_key TEXT NOT NULL,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  paid_amount NUMERIC(12,0) NOT NULL DEFAULT 0,
  paid_at TIMESTAMPTZ,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
  UNIQUE (category_id, month_key)
);

-- 6. Meal Plans (Planner Menu 30 Hari - 2x Masak: Pagi & Malam)
CREATE TABLE IF NOT EXISTS public.meal_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  plan_month TEXT NOT NULL,
  day_number INTEGER NOT NULL CHECK (day_number BETWEEN 1 AND 30),
  slot TEXT NOT NULL CHECK (slot IN ('pagi', 'malam')),
  recipe_id TEXT NOT NULL,
  dish_title TEXT NOT NULL,
  protein_type TEXT NOT NULL CHECK (protein_type IN ('telur', 'tahu', 'tempe', 'ikan', 'kombinasi')),
  veggie_style TEXT NOT NULL CHECK (veggie_style IN ('tumis', 'kuah')),
  shared_base_note TEXT,
  ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  estimated_cost NUMERIC(12,0) NOT NULL DEFAULT 0,
  is_cooked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (household_id, plan_month, day_number, slot)
);

-- 7. Grocery Checks (Centang Daftar Belanja Tukang Sayur)
CREATE TABLE IF NOT EXISTS public.grocery_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  plan_month TEXT NOT NULL,
  cycle_key TEXT NOT NULL,
  item_key TEXT NOT NULL,
  is_checked BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (household_id, plan_month, cycle_key, item_key)
);

-- 8. Household Reminders (Agenda & Pengingat Mendatang Suami-Istri)
CREATE TABLE IF NOT EXISTS public.household_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  reminder_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reminder_time TEXT,
  category TEXT NOT NULL CHECK (category IN ('keuangan', 'rumah', 'belanja', 'keluarga')) DEFAULT 'rumah',
  notes TEXT,
  is_done BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL DEFAULT 'Anggota',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes untuk performa query bulanan
CREATE INDEX IF NOT EXISTS idx_profiles_household ON public.profiles(household_id);
CREATE INDEX IF NOT EXISTS idx_accounts_household ON public.financial_accounts(household_id);
CREATE INDEX IF NOT EXISTS idx_categories_household ON public.budget_categories(household_id);
CREATE INDEX IF NOT EXISTS idx_transactions_household_date ON public.transactions(household_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_bill_payments_household_month ON public.bill_payments(household_id, month_key);
CREATE INDEX IF NOT EXISTS idx_meal_plans_household_month ON public.meal_plans(household_id, plan_month, day_number);
CREATE INDEX IF NOT EXISTS idx_grocery_checks_household_cycle ON public.grocery_checks(household_id, plan_month, cycle_key);
CREATE INDEX IF NOT EXISTS idx_reminders_household_date ON public.household_reminders(household_id, reminder_date ASC);

-- ============================================================================
-- Helper Functions (SECURITY DEFINER untuk mencegah infinite recursion RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_my_household_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT household_id
  FROM public.profiles
  WHERE id = auth.uid() AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_my_household_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'super_admin'
      AND is_active = true
  );
$$;

-- Seed 8 Pos Budget Default Rumah Tangga
CREATE OR REPLACE FUNCTION public.seed_household_defaults(p_household_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.budget_categories WHERE household_id = p_household_id) THEN
    RETURN;
  END IF;

  INSERT INTO public.budget_categories (household_id, name, group_type, icon, color, monthly_limit, due_day, sort_order)
  VALUES
    (p_household_id, 'Kontrakan', 'fixed_bill', 'home', '#2F6B4F', 1200000, 1, 1),
    (p_household_id, 'Hutang / Cicilan', 'fixed_bill', 'credit-card', '#B45309', 500000, 5, 2),
    (p_household_id, 'Listrik', 'fixed_bill', 'zap', '#D97706', 250000, 15, 3),
    (p_household_id, 'Kuota Internet', 'fixed_bill', 'wifi', '#2563EB', 150000, 20, 4),
    (p_household_id, 'Belanja Sayur & Masak', 'living', 'shopping-basket', '#15803D', 900000, NULL, 5),
    (p_household_id, 'Belanja Makanan / Jajan', 'living', 'utensils', '#0D9488', 450000, NULL, 6),
    (p_household_id, 'Bensin', 'living', 'fuel', '#4F46E5', 250000, NULL, 7),
    (p_household_id, 'Servis Motor (Oli, dll)', 'sinking_fund', 'wrench', '#7C3AED', 120000, NULL, 8);
END;
$$;

-- Bootstrap rumah tangga pertama kali untuk user yang baru signUp menjadi super_admin
CREATE OR REPLACE FUNCTION public.bootstrap_household_for_user(
  p_household_name TEXT,
  p_full_name TEXT,
  p_avatar_label TEXT DEFAULT 'Suami / Admin'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_household_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT household_id INTO v_household_id FROM public.profiles WHERE id = v_uid;
  IF v_household_id IS NOT NULL THEN
    RETURN v_household_id;
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;

  INSERT INTO public.households (name, created_by)
  VALUES (COALESCE(NULLIF(trim(p_household_name), ''), 'Keluarga Kami'), v_uid)
  RETURNING id INTO v_household_id;

  INSERT INTO public.profiles (id, household_id, full_name, email, role, is_active, avatar_label)
  VALUES (
    v_uid,
    v_household_id,
    COALESCE(NULLIF(trim(p_full_name), ''), 'Kepala Keluarga'),
    COALESCE(v_email, ''),
    'super_admin',
    true,
    COALESCE(NULLIF(trim(p_avatar_label), ''), 'Super Admin')
  );

  PERFORM public.seed_household_defaults(v_household_id);

  RETURN v_household_id;
END;
$$;

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grocery_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_reminders ENABLE ROW LEVEL SECURITY;

-- Policies: households
DROP POLICY IF EXISTS "households_select_own" ON public.households;
CREATE POLICY "households_select_own" ON public.households
  FOR SELECT USING (id = public.get_my_household_id());

DROP POLICY IF EXISTS "households_update_admin" ON public.households;
CREATE POLICY "households_update_admin" ON public.households
  FOR UPDATE USING (id = public.get_my_household_id() AND public.is_my_household_super_admin());

-- Policies: profiles
DROP POLICY IF EXISTS "profiles_select_household" ON public.profiles;
CREATE POLICY "profiles_select_household" ON public.profiles
  FOR SELECT USING (household_id = public.get_my_household_id() OR id = auth.uid());

DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin" ON public.profiles
  FOR UPDATE USING (
    id = auth.uid()
    OR (household_id = public.get_my_household_id() AND public.is_my_household_super_admin())
  );

-- Policies: budget_categories
DROP POLICY IF EXISTS "categories_all_household" ON public.budget_categories;
CREATE POLICY "categories_all_household" ON public.budget_categories
  FOR ALL USING (household_id = public.get_my_household_id())
  WITH CHECK (household_id = public.get_my_household_id());

-- Policies: financial_accounts
DROP POLICY IF EXISTS "accounts_all_household" ON public.financial_accounts;
CREATE POLICY "accounts_all_household" ON public.financial_accounts
  FOR ALL USING (household_id = public.get_my_household_id())
  WITH CHECK (household_id = public.get_my_household_id());

-- Policies: transactions
DROP POLICY IF EXISTS "transactions_all_household" ON public.transactions;
CREATE POLICY "transactions_all_household" ON public.transactions
  FOR ALL USING (household_id = public.get_my_household_id())
  WITH CHECK (household_id = public.get_my_household_id());

-- Policies: bill_payments
DROP POLICY IF EXISTS "bill_payments_all_household" ON public.bill_payments;
CREATE POLICY "bill_payments_all_household" ON public.bill_payments
  FOR ALL USING (household_id = public.get_my_household_id())
  WITH CHECK (household_id = public.get_my_household_id());

-- Policies: meal_plans
DROP POLICY IF EXISTS "meal_plans_all_household" ON public.meal_plans;
CREATE POLICY "meal_plans_all_household" ON public.meal_plans
  FOR ALL USING (household_id = public.get_my_household_id())
  WITH CHECK (household_id = public.get_my_household_id());

-- Policies: grocery_checks
DROP POLICY IF EXISTS "grocery_checks_all_household" ON public.grocery_checks;
CREATE POLICY "grocery_checks_all_household" ON public.grocery_checks
  FOR ALL USING (household_id = public.get_my_household_id())
  WITH CHECK (household_id = public.get_my_household_id());

-- Policies: household_reminders
DROP POLICY IF EXISTS "reminders_all_household" ON public.household_reminders;
CREATE POLICY "reminders_all_household" ON public.household_reminders
  FOR ALL USING (household_id = public.get_my_household_id())
  WITH CHECK (household_id = public.get_my_household_id());
