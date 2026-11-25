-- =============================================================================
-- OLTREX MASTER SCHEMA: ARCHITECTURAL PLANNING & CONSTRUCTION MARKETPLACE
-- Multi-User, Multi-Profile Architecture with Row Level Security (RLS)
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. ACCOUNTS & PROFILES (ONE ACCOUNT -> MULTIPLE PROFILES)
-- -----------------------------------------------------------------------------

-- Account settings and active persona tracking
CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  active_role TEXT NOT NULL DEFAULT 'homeowner' CHECK (active_role IN ('homeowner', 'contractor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Homeowner Profiles
CREATE TABLE IF NOT EXISTS public.homeowner_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  state TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Contractor Profiles
CREATE TABLE IF NOT EXISTS public.contractor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  business_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  specializations TEXT[] NOT NULL DEFAULT '{}',
  years_experience INT NOT NULL DEFAULT 0 CHECK (years_experience >= 0),
  service_locations TEXT[] NOT NULL DEFAULT '{}',
  description TEXT,
  portfolio_highlights TEXT,
  license_number TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Public Contractor Directory View (Sanitized, NO private phone/email exposed)
CREATE OR REPLACE VIEW public.contractor_directory AS
SELECT
  id,
  full_name AS display_name,
  business_name,
  specializations,
  years_experience,
  service_locations,
  description,
  portfolio_highlights,
  license_number,
  created_at
FROM public.contractor_profiles
WHERE is_public = true;

-- -----------------------------------------------------------------------------
-- 2. PROJECTS (HOMEOWNER SPATIAL PLANNING & MARKETPLACE BRIEFS)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  client_name TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'In Planning' CHECK (status IN ('In Planning', 'Permitting', 'Under Construction', 'Completed')),
  target_completion_date DATE,
  house_type TEXT DEFAULT '',
  architectural_style TEXT DEFAULT '',
  target_budget NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (target_budget >= 0),
  currency_code TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  currency_name TEXT NOT NULL DEFAULT 'Indian Rupee',
  address JSONB NOT NULL DEFAULT '{}'::jsonb,
  plot_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  floors JSONB NOT NULL DEFAULT '[]'::jsonb,
  visibility TEXT NOT NULL DEFAULT 'draft' CHECK (visibility IN ('draft', 'published', 'archived')),
  published_at TIMESTAMPTZ,
  awarded_contractor_id UUID REFERENCES public.contractor_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_owner ON public.projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_visibility ON public.projects(visibility);
CREATE INDEX IF NOT EXISTS idx_projects_awarded ON public.projects(awarded_contractor_id);

-- -----------------------------------------------------------------------------
-- 3. QUOTATIONS (CONTRACTOR PROPOSALS & ITEMIZATION)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  contractor_id UUID NOT NULL REFERENCES public.contractor_profiles(id) ON DELETE CASCADE,
  contractor_name TEXT NOT NULL,
  contractor_business TEXT,
  total_amount NUMERIC(15, 2) NOT NULL CHECK (total_amount >= 0),
  estimated_duration_weeks INT NOT NULL DEFAULT 0 CHECK (estimated_duration_weeks >= 0),
  scope_of_work TEXT NOT NULL,
  materials_description TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  terms_and_exclusions TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'accepted', 'rejected', 'withdrawn')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_project_contractor_quotation UNIQUE (project_id, contractor_id)
);

CREATE INDEX IF NOT EXISTS idx_quotations_project ON public.quotations(project_id);
CREATE INDEX IF NOT EXISTS idx_quotations_contractor ON public.quotations(contractor_id);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON public.quotations(status);

-- -----------------------------------------------------------------------------
-- 4. MILESTONES (SCHEDULE & ACTUAL PROGRESS TRACKING)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  phase TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Upcoming' CHECK (status IN ('Completed', 'In Progress', 'Upcoming')),
  target_date DATE,
  actual_completion_date DATE,
  progress_percent INT NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  notes TEXT,
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_milestones_project ON public.milestones(project_id);

-- -----------------------------------------------------------------------------
-- 5. TEAM & LABOUR MANAGEMENT
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'professional' CHECK (category IN ('professional', 'contractor', 'labour')),
  phone TEXT,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Pending', 'Completed')),
  daily_wage_rate NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (daily_wage_rate >= 0),
  trade TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_team_members_project ON public.team_members(project_id);

CREATE TABLE IF NOT EXISTS public.labour_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  team_member_id UUID NOT NULL REFERENCES public.team_members(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  period_start DATE,
  period_end DATE,
  days_worked NUMERIC(5, 1) DEFAULT 0 CHECK (days_worked >= 0),
  payment_status TEXT NOT NULL DEFAULT 'Paid' CHECK (payment_status IN ('Paid', 'Pending', 'Approved')),
  payment_method TEXT NOT NULL DEFAULT 'Bank Transfer',
  reference_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_labour_payments_project ON public.labour_payments(project_id);
CREATE INDEX IF NOT EXISTS idx_labour_payments_member ON public.labour_payments(team_member_id);

-- -----------------------------------------------------------------------------
-- 6. DEDICATED FINANCIAL MANAGEMENT
-- -----------------------------------------------------------------------------

-- Budget Category Allocations per Project
CREATE TABLE IF NOT EXISTS public.budget_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  category_name TEXT NOT NULL,
  allocated_amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (allocated_amount >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_project_budget_category UNIQUE (project_id, category_name)
);

CREATE INDEX IF NOT EXISTS idx_budget_allocations_project ON public.budget_allocations(project_id);

-- Supplier Orders & Material Purchases
CREATE TABLE IF NOT EXISTS public.supplier_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  supplier_name TEXT NOT NULL,
  material_type TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'units',
  unit_rate NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_cost NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  delivery_status TEXT NOT NULL DEFAULT 'Pending' CHECK (delivery_status IN ('Pending', 'Dispatched', 'Delivered', 'Cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Paid', 'Partially Paid', 'Pending')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_supplier_orders_project ON public.supplier_orders(project_id);

-- Financial Transactions (Actual Income & Expenses Ledger)
CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('expense', 'budget_inflow')),
  category TEXT NOT NULL,
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_status TEXT NOT NULL DEFAULT 'Paid' CHECK (payment_status IN ('Paid', 'Pending', 'Approved')),
  description TEXT NOT NULL,
  recipient_type TEXT CHECK (recipient_type IN ('contractor', 'labour', 'supplier', 'other')),
  recipient_name TEXT,
  linked_contractor_id UUID REFERENCES public.contractor_profiles(id) ON DELETE SET NULL,
  linked_member_id UUID REFERENCES public.team_members(id) ON DELETE SET NULL,
  invoice_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_project ON public.financial_transactions(project_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.financial_transactions(payment_date);

-- -----------------------------------------------------------------------------
-- 7. ATOMIC BUSINESS LOGIC: SINGLE-WINNER QUOTATION ACCEPTANCE
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.accept_quotation(
  p_quotation_id UUID,
  p_project_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_project RECORD;
  v_quotation RECORD;
BEGIN
  -- 1. Verify project exists and caller owns it
  SELECT * INTO v_project FROM public.projects WHERE id = p_project_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Project not found';
  END IF;

  IF v_project.owner_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized: only project owner can accept quotations';
  END IF;

  -- 2. Verify quotation exists and belongs to this project
  SELECT * INTO v_quotation FROM public.quotations WHERE id = p_quotation_id AND project_id = p_project_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quotation not found for this project';
  END IF;

  IF v_quotation.status = 'accepted' THEN
    RETURN jsonb_build_object('success', true, 'message', 'Quotation is already accepted');
  END IF;

  -- 3. Atomic Single-Winner Update:
  -- A. Set accepted quotation
  UPDATE public.quotations
  SET status = 'accepted', decided_at = now(), updated_at = now()
  WHERE id = p_quotation_id;

  -- B. Reject all remaining open quotations for this project
  UPDATE public.quotations
  SET status = 'rejected', decided_at = now(), rejection_reason = 'Another contractor was selected', updated_at = now()
  WHERE project_id = p_project_id AND id != p_quotation_id AND status IN ('submitted', 'under_review');

  -- C. Update project awarded contractor and advance status to Under Construction
  UPDATE public.projects
  SET
    awarded_contractor_id = v_quotation.contractor_id,
    status = 'Under Construction',
    updated_at = now()
  WHERE id = p_project_id;

  RETURN jsonb_build_object(
    'success', true,
    'projectId', p_project_id,
    'awardedContractorId', v_quotation.contractor_id,
    'quotationId', p_quotation_id
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homeowner_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contractor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.labour_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;

-- ACCOUNTS POLICIES
CREATE POLICY accounts_select_own ON public.accounts FOR SELECT USING (id = auth.uid());
CREATE POLICY accounts_insert_own ON public.accounts FOR INSERT WITH CHECK (id = auth.uid());
CREATE POLICY accounts_update_own ON public.accounts FOR UPDATE USING (id = auth.uid());

-- HOMEOWNER PROFILES POLICIES
CREATE POLICY homeowner_select_own ON public.homeowner_profiles FOR SELECT USING (account_id = auth.uid());
CREATE POLICY homeowner_insert_own ON public.homeowner_profiles FOR INSERT WITH CHECK (account_id = auth.uid());
CREATE POLICY homeowner_update_own ON public.homeowner_profiles FOR UPDATE USING (account_id = auth.uid());
CREATE POLICY homeowner_delete_own ON public.homeowner_profiles FOR DELETE USING (account_id = auth.uid());

-- CONTRACTOR PROFILES POLICIES
-- Contractors can manage their own profile
CREATE POLICY contractor_select_own ON public.contractor_profiles FOR SELECT USING (account_id = auth.uid());
CREATE POLICY contractor_insert_own ON public.contractor_profiles FOR INSERT WITH CHECK (account_id = auth.uid());
CREATE POLICY contractor_update_own ON public.contractor_profiles FOR UPDATE USING (account_id = auth.uid());
CREATE POLICY contractor_delete_own ON public.contractor_profiles FOR DELETE USING (account_id = auth.uid());
-- Anyone can read public contractor profiles (via the view or public flag)
CREATE POLICY contractor_select_public ON public.contractor_profiles FOR SELECT USING (is_public = true);

-- PROJECTS POLICIES
-- Homeowner can read their own projects; contractors can read published projects
CREATE POLICY projects_select ON public.projects FOR SELECT USING (
  owner_id = auth.uid() OR visibility = 'published'
);
CREATE POLICY projects_insert ON public.projects FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY projects_update ON public.projects FOR UPDATE USING (owner_id = auth.uid());
CREATE POLICY projects_delete ON public.projects FOR DELETE USING (owner_id = auth.uid());

-- QUOTATIONS POLICIES
-- Homeowner (project owner) or submitting contractor can select quotations
CREATE POLICY quotations_select ON public.quotations FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid()) OR
  contractor_id IN (SELECT id FROM public.contractor_profiles WHERE account_id = auth.uid())
);
-- Only contractors can insert quotations, and only on published projects
CREATE POLICY quotations_insert ON public.quotations FOR INSERT WITH CHECK (
  contractor_id IN (SELECT id FROM public.contractor_profiles WHERE account_id = auth.uid()) AND
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.visibility = 'published')
);
-- Contractor can update their own unaccepted quotation; project owner can update status via accept_quotation()
CREATE POLICY quotations_update ON public.quotations FOR UPDATE USING (
  contractor_id IN (SELECT id FROM public.contractor_profiles WHERE account_id = auth.uid()) OR
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);
CREATE POLICY quotations_delete ON public.quotations FOR DELETE USING (
  contractor_id IN (SELECT id FROM public.contractor_profiles WHERE account_id = auth.uid()) AND
  status IN ('submitted', 'withdrawn')
);

-- MILESTONES POLICIES
-- Project owner or awarded contractor can view milestones
CREATE POLICY milestones_select ON public.milestones FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_id AND (
      p.owner_id = auth.uid() OR
      p.awarded_contractor_id IN (SELECT id FROM public.contractor_profiles WHERE account_id = auth.uid())
    )
  )
);
-- Project owner can manage milestones
CREATE POLICY milestones_insert ON public.milestones FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);
-- Project owner can update milestones; awarded contractor can update status/progress
CREATE POLICY milestones_update ON public.milestones FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_id AND (
      p.owner_id = auth.uid() OR
      p.awarded_contractor_id IN (SELECT id FROM public.contractor_profiles WHERE account_id = auth.uid())
    )
  )
);
CREATE POLICY milestones_delete ON public.milestones FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);

-- TEAM & LABOUR POLICIES (Project Owner Only)
CREATE POLICY team_members_all ON public.team_members FOR ALL USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);

CREATE POLICY labour_payments_all ON public.labour_payments FOR ALL USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);

-- FINANCE POLICIES (Project Owner Only)
CREATE POLICY budget_allocations_all ON public.budget_allocations FOR ALL USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);

CREATE POLICY supplier_orders_all ON public.supplier_orders FOR ALL USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);

CREATE POLICY financial_transactions_all ON public.financial_transactions FOR ALL USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);
