-- =============================================================================
-- OLTREX MVP DATABASE MIGRATION (PHASE 2 IMPLEMENTATION)
-- File: supabase/migrations/20261124170000_oltrex_mvp_schema.sql
-- Architecture: Minimal Five-Table Schema, Dual Personas, Privacy Barriers,
-- Storage Read-Only Segregation & Hardened Concurrency RPCs
-- =============================================================================

-- Enable required cryptographic extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. DEFENSIVE PREFLIGHT & LEGACY POLICY CLEANUP
-- Safely drops obsolete or insecure policies without touching data or tables
-- -----------------------------------------------------------------------------

DO $$
BEGIN
  RAISE NOTICE '[OLTREX MIGRATION] Executing preflight checks and legacy policy harmonization...';

  -- 1. Safely drop legacy quotation policies ONLY if the table physically exists
  IF to_regclass('public.quotations') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS quotations_contractor_manage ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_update_homeowner_reject ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_update_contractor_pending ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_contractor_update_terms ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_insert_contractor ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_contractor_select ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_select_contractor ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_select_homeowner ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_select ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_insert ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_update ON public.quotations';
    EXECUTE 'DROP POLICY IF EXISTS quotations_delete ON public.quotations';
  END IF;

  -- 2. Safely drop legacy contractor profile policies ONLY if the table physically exists
  IF to_regclass('public.contractor_profiles') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS contractor_select_public ON public.contractor_profiles';
    EXECUTE 'DROP POLICY IF EXISTS contractor_manage_own ON public.contractor_profiles';
    EXECUTE 'DROP POLICY IF EXISTS contractor_awarded_select ON public.contractor_profiles';
    EXECUTE 'DROP POLICY IF EXISTS contractor_select_own ON public.contractor_profiles';
    EXECUTE 'DROP POLICY IF EXISTS contractor_insert_own ON public.contractor_profiles';
    EXECUTE 'DROP POLICY IF EXISTS contractor_update_own ON public.contractor_profiles';
    EXECUTE 'DROP POLICY IF EXISTS contractor_delete_own ON public.contractor_profiles';
  END IF;

  -- 3. Safely drop legacy project policies ONLY if the table physically exists
  IF to_regclass('public.projects') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS projects_owner_manage ON public.projects';
    EXECUTE 'DROP POLICY IF EXISTS projects_contractor_published ON public.projects';
    EXECUTE 'DROP POLICY IF EXISTS projects_contractor_view_published ON public.projects';
    EXECUTE 'DROP POLICY IF EXISTS projects_awarded_contractor_select ON public.projects';
    EXECUTE 'DROP POLICY IF EXISTS projects_select ON public.projects';
    EXECUTE 'DROP POLICY IF EXISTS projects_insert ON public.projects';
    EXECUTE 'DROP POLICY IF EXISTS projects_update ON public.projects';
    EXECUTE 'DROP POLICY IF EXISTS projects_delete ON public.projects';
  END IF;

  -- 4. Safely drop legacy homeowner profile policies ONLY if the table physically exists
  IF to_regclass('public.homeowner_profiles') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS homeowner_manage_own ON public.homeowner_profiles';
    EXECUTE 'DROP POLICY IF EXISTS homeowner_select_own ON public.homeowner_profiles';
    EXECUTE 'DROP POLICY IF EXISTS homeowner_insert_own ON public.homeowner_profiles';
    EXECUTE 'DROP POLICY IF EXISTS homeowner_update_own ON public.homeowner_profiles';
    EXECUTE 'DROP POLICY IF EXISTS homeowner_delete_own ON public.homeowner_profiles';
  END IF;

  -- 5. Safely drop legacy account policies ONLY if the table physically exists
  IF to_regclass('public.accounts') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS accounts_manage_own ON public.accounts';
    EXECUTE 'DROP POLICY IF EXISTS accounts_select_own ON public.accounts';
    EXECUTE 'DROP POLICY IF EXISTS accounts_insert_own ON public.accounts';
    EXECUTE 'DROP POLICY IF EXISTS accounts_update_own ON public.accounts';
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. ACCOUNTS & PROFILES (ONE AUTH IDENTITY -> DUAL PERSONAS)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  active_role TEXT NOT NULL DEFAULT 'homeowner' CHECK (active_role IN ('homeowner', 'contractor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
  -- Private by default: contractor must intentionally opt-in to public directory discovery
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. PROJECTS (HOMEOWNER SPATIAL PLANNING & MARKETPLACE BRIEFS)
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
-- 4. QUOTATIONS (CONTRACTOR PROPOSALS & ITEMIZATION)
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

-- Physical Constraint: Exactly one accepted quotation per project
CREATE UNIQUE INDEX IF NOT EXISTS idx_single_accepted_quote_per_project
  ON public.quotations(project_id)
  WHERE (status = 'accepted');

-- -----------------------------------------------------------------------------
-- 5. SANITIZED VIEWS (SECURITY BARRIERS)
-- -----------------------------------------------------------------------------

-- A. Sanitized Public Contractor Directory (License number, email, phone excluded)
CREATE OR REPLACE VIEW public.contractor_directory
WITH (security_barrier = true) AS
SELECT
  id,
  full_name AS display_name,
  business_name,
  specializations,
  years_experience,
  service_locations,
  description,
  portfolio_highlights,
  created_at
FROM public.contractor_profiles
WHERE is_public = true;

-- B. Sanitized Marketplace Projects View (Street address, parcel survey, client name, and private room notes excluded)
CREATE OR REPLACE VIEW public.marketplace_projects
WITH (security_barrier = true) AS
SELECT
  p.id,
  p.name,
  p.description,
  p.status,
  p.house_type,
  p.architectural_style,
  p.target_budget,
  p.currency_code,
  p.currency_symbol,
  p.currency_name,
  p.target_completion_date,
  p.published_at,
  -- Masked General Location (Region/City only; NO street address or postal code)
  jsonb_build_object(
    'countryName', p.address->>'countryName',
    'stateName', p.address->>'stateName',
    'city', p.address->>'city',
    'locality', p.address->>'locality'
  ) AS general_location,
  jsonb_build_object(
    'countryName', p.address->>'countryName',
    'stateName', p.address->>'stateName',
    'city', p.address->>'city',
    'locality', p.address->>'locality'
  ) AS address,
  -- Masked Spatial Parameters (Dimensions and Terrain only; NO deeds, setbacks, or survey notes)
  jsonb_build_object(
    'area', (p.plot_details->>'area')::numeric,
    'unit', p.plot_details->>'unit',
    'shape', p.plot_details->>'shape',
    'facing', p.plot_details->>'facing',
    'terrain', p.plot_details->>'terrain',
    'roadAccessType', p.plot_details->>'roadAccessType'
  ) AS construction_plot_specs,
  jsonb_build_object(
    'area', (p.plot_details->>'area')::numeric,
    'unit', p.plot_details->>'unit',
    'shape', p.plot_details->>'shape',
    'facing', p.plot_details->>'facing',
    'terrain', p.plot_details->>'terrain',
    'roadAccessType', p.plot_details->>'roadAccessType'
  ) AS plot_details,
  -- Sanitized Architectural Program (Floor names, level keys, room quantities & dimensions only; NO private room notes or homeowner memos)
  COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', f->>'id',
          'floorKey', f->>'floorKey',
          'name', f->>'name',
          'rooms', COALESCE(
            (
              SELECT jsonb_agg(
                jsonb_build_object(
                  'id', r->>'id',
                  'type', r->>'type',
                  'customName', r->>'customName',
                  'quantity', COALESCE((r->>'quantity')::int, 1),
                  'lengthFt', (r->>'lengthFt')::numeric,
                  'widthFt', (r->>'widthFt')::numeric
                )
              )
              FROM jsonb_array_elements(COALESCE(f->'rooms', '[]'::jsonb)) r
            ),
            '[]'::jsonb
          )
        )
      )
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p.floors) = 'array' THEN p.floors
          ELSE '[]'::jsonb
        END
      ) f
    ),
    '[]'::jsonb
  ) AS floors,
  COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', f->>'id',
          'floorKey', f->>'floorKey',
          'name', f->>'name',
          'rooms', COALESCE(
            (
              SELECT jsonb_agg(
                jsonb_build_object(
                  'id', r->>'id',
                  'type', r->>'type',
                  'customName', r->>'customName',
                  'quantity', COALESCE((r->>'quantity')::int, 1),
                  'lengthFt', (r->>'lengthFt')::numeric,
                  'widthFt', (r->>'widthFt')::numeric
                )
              )
              FROM jsonb_array_elements(COALESCE(f->'rooms', '[]'::jsonb)) r
            ),
            '[]'::jsonb
          )
        )
      )
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p.floors) = 'array' THEN p.floors
          ELSE '[]'::jsonb
        END
      ) f
    ),
    '[]'::jsonb
  ) AS floors_schedule
FROM public.projects p
WHERE p.visibility = 'published';

-- -----------------------------------------------------------------------------
-- 6. NARROWLY SCOPED AUTHORIZATION HELPERS & PRIVATE STORAGE
-- Prevents circular RLS evaluation between projects, profiles, and quotations.
-- All helpers derive caller identity strictly via auth.uid(), return boolean only,
-- run with fixed search_path = pg_catalog, public, pg_temp, and revoke public access.
-- -----------------------------------------------------------------------------

-- Helper 1: Verify caller is the contractor awarded a given project
CREATE OR REPLACE FUNCTION public.is_awarded_contractor_for_project(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_project_id IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.projects p
    JOIN public.contractor_profiles cp ON cp.id = p.awarded_contractor_id
    WHERE p.id = p_project_id
      AND cp.account_id = auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_awarded_contractor_for_project(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_awarded_contractor_for_project(UUID) TO authenticated;

-- Helper 2: Verify a contractor profile was awarded by the current homeowner
CREATE OR REPLACE FUNCTION public.is_contractor_awarded_by_current_user(p_contractor_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_contractor_id IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.owner_id = auth.uid()
      AND p.awarded_contractor_id = p_contractor_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_contractor_awarded_by_current_user(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_contractor_awarded_by_current_user(UUID) TO authenticated;

-- Helper 3: Verify caller owns the specified project
CREATE OR REPLACE FUNCTION public.is_project_owner(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_project_id IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.id = p_project_id
      AND p.owner_id = auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_project_owner(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_project_owner(UUID) TO authenticated;

-- Helper 4: Verify caller owns the specified contractor profile
CREATE OR REPLACE FUNCTION public.is_contractor_profile_owner(p_contractor_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_contractor_id IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.contractor_profiles cp
    WHERE cp.id = p_contractor_id
      AND cp.account_id = auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_contractor_profile_owner(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_contractor_profile_owner(UUID) TO authenticated;

-- Helper 5: Verify project is published, in planning/permitting, and open for bids
CREATE OR REPLACE FUNCTION public.is_project_open_for_bidding(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF p_project_id IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.id = p_project_id
      AND p.visibility = 'published'
      AND p.status IN ('In Planning', 'Permitting')
      AND p.awarded_contractor_id IS NULL
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_project_open_for_bidding(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_project_open_for_bidding(UUID) TO authenticated;

-- Helper 6: Verify current user possesses an active contractor profile
CREATE OR REPLACE FUNCTION public.has_contractor_profile()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.contractor_profiles cp
    WHERE cp.account_id = auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.has_contractor_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_contractor_profile() TO authenticated;

-- Attachment Access Helper (used by Supabase Storage policies configured in Dashboard)
CREATE OR REPLACE FUNCTION public.can_access_project_attachment(
  p_project_id_text TEXT,
  p_folder TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_auth_uid UUID;
  v_project_id UUID;
  v_owner_id UUID;
  v_visibility TEXT;
  v_awarded_contractor_id UUID;
BEGIN
  -- 1. Derive caller identity strictly from authenticated context
  v_auth_uid := auth.uid();
  IF v_auth_uid IS NULL OR p_project_id_text IS NULL OR p_folder IS NULL THEN
    RETURN false;
  END IF;

  -- 2. Reject unexpected folder names strictly
  IF p_folder NOT IN ('public', 'private') THEN
    RETURN false;
  END IF;

  -- 3. Strict UUID format verification on path segment 1
  IF p_project_id_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN false;
  END IF;

  v_project_id := p_project_id_text::uuid;

  SELECT owner_id, visibility, awarded_contractor_id
  INTO v_owner_id, v_visibility, v_awarded_contractor_id
  FROM public.projects
  WHERE id = v_project_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- 4. Access Condition 1: Project Owner has full read access to all project files
  IF v_owner_id = v_auth_uid THEN
    RETURN true;
  END IF;

  -- 5. Access Condition 2: Verified Contractors can read public attachments on published projects
  IF p_folder = 'public' AND v_visibility = 'published' THEN
    IF EXISTS (
      SELECT 1 FROM public.contractor_profiles
      WHERE account_id = v_auth_uid
    ) THEN
      RETURN true;
    END IF;
  END IF;

  -- 6. Access Condition 3: Awarded Contractor has read access to private execution files post-award
  IF p_folder = 'private' AND v_awarded_contractor_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.contractor_profiles
      WHERE id = v_awarded_contractor_id AND account_id = v_auth_uid
    ) THEN
      RETURN true;
    END IF;
  END IF;

  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.can_access_project_attachment(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_project_attachment(TEXT, TEXT) TO authenticated;

-- Note: Storage bucket ('project-attachments') and storage.objects policies are
-- configured via the Supabase Dashboard Storage UI (see supabase/storage_setup_reference.sql).

-- -----------------------------------------------------------------------------
-- 7. SECURED CONCURRENCY RPCS (QUOTATION LIFECYCLE)
-- All RPCs use fixed search_path = pg_catalog, public, pg_temp, enforce fully
-- schema-qualified references, pessimistic lock hierarchies, and revoke public access.
-- -----------------------------------------------------------------------------

-- A. Accept Quotation RPC: Single-Winner Transition, Consistent Lock Order, Anti-Self-Dealing
CREATE OR REPLACE FUNCTION public.accept_quotation(
  p_quotation_id UUID,
  p_project_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_project RECORD;
  v_quotation RECORD;
  v_contractor_account_id UUID;
BEGIN
  -- 1. PESSIMISTIC LOCK: Lock project record FIRST in global lock hierarchy
  SELECT id, owner_id, status, awarded_contractor_id, visibility
  INTO v_project
  FROM public.projects
  WHERE id = p_project_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'PROJECT_NOT_FOUND', 'message', 'The specified project does not exist.');
  END IF;

  -- 2. AUTHORIZATION: Confirm caller owns the project
  IF v_project.owner_id != auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED', 'message', 'Only the project owner can accept quotations.');
  END IF;

  -- 3. PESSIMISTIC LOCK: Lock target quotation SECOND in global lock hierarchy
  SELECT id, project_id, contractor_id, status
  INTO v_quotation
  FROM public.quotations
  WHERE id = p_quotation_id AND project_id = p_project_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'QUOTATION_NOT_FOUND', 'message', 'Quotation not found for this project.');
  END IF;

  -- 4. IDEMPOTENCY & DATA CONSISTENCY SAFEGUARD
  IF v_project.awarded_contractor_id IS NOT NULL THEN
    IF v_quotation.status = 'accepted' THEN
      IF v_quotation.contractor_id = v_project.awarded_contractor_id THEN
        RETURN jsonb_build_object(
          'success', true,
          'message', 'Quotation is already accepted and awarded.',
          'projectId', p_project_id,
          'awardedContractorId', v_project.awarded_contractor_id,
          'quotationId', p_quotation_id
        );
      ELSE
        RETURN jsonb_build_object(
          'success', false,
          'error', 'DATA_CONSISTENCY_ERROR',
          'message', 'Database consistency conflict: quotation is marked accepted but does not match project awarded contractor.'
        );
      END IF;
    END IF;
    RETURN jsonb_build_object('success', false, 'error', 'PROJECT_ALREADY_AWARDED', 'message', 'This project has already been awarded to another contractor.');
  END IF;

  -- 5. ELIGIBILITY: Confirm project is currently in an open published planning state
  IF v_project.visibility != 'published' THEN
    RETURN jsonb_build_object('success', false, 'error', 'PROJECT_NOT_PUBLISHED', 'message', 'Project must be published to accept quotations.');
  END IF;

  IF v_project.status NOT IN ('In Planning', 'Permitting') THEN
    RETURN jsonb_build_object('success', false, 'error', 'INVALID_PROJECT_STATUS', 'message', 'Project is not in an eligible planning phase.');
  END IF;

  IF v_quotation.status NOT IN ('submitted', 'under_review') THEN
    RETURN jsonb_build_object('success', false, 'error', 'INELIGIBLE_STATUS', 'message', 'Quotation is no longer active for acceptance.');
  END IF;

  -- 6. ANTI-SELF-DEALING CHECK: Reject if homeowner is bidding on their own project
  SELECT account_id INTO v_contractor_account_id
  FROM public.contractor_profiles
  WHERE id = v_quotation.contractor_id;

  IF v_contractor_account_id = auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'SELF_DEALING_REJECTED', 'message', 'Self-dealing is prohibited. Homeowners cannot accept quotations from their own contractor profile.');
  END IF;

  -- 7. ATOMIC TRANSITIONS (Protected by Transaction & Physical Unique Index)
  -- A. Mark winning quotation as accepted
  UPDATE public.quotations
  SET status = 'accepted', decided_at = now(), updated_at = now()
  WHERE id = p_quotation_id;

  -- B. Atomically reject all other open bids for this project
  UPDATE public.quotations
  SET status = 'rejected',
      decided_at = now(),
      rejection_reason = 'Another contractor quotation was selected.',
      updated_at = now()
  WHERE project_id = p_project_id
    AND id != p_quotation_id
    AND status IN ('submitted', 'under_review');

  -- C. Award project, transition status, and archive from marketplace
  UPDATE public.projects
  SET
    awarded_contractor_id = v_quotation.contractor_id,
    status = 'Under Construction',
    visibility = 'archived',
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

REVOKE ALL ON FUNCTION public.accept_quotation(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_quotation(UUID, UUID) TO authenticated;

-- B. Reject Quotation RPC: Consistent Lock Order, Pre-Award Verification
CREATE OR REPLACE FUNCTION public.reject_quotation(
  p_quotation_id UUID,
  p_project_id UUID,
  p_rejection_reason TEXT DEFAULT 'Homeowner declined quotation terms.'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_project RECORD;
  v_quotation RECORD;
BEGIN
  -- 1. PESSIMISTIC LOCK: Lock project record FIRST in global lock hierarchy
  SELECT id, owner_id, status, awarded_contractor_id, visibility
  INTO v_project
  FROM public.projects
  WHERE id = p_project_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'PROJECT_NOT_FOUND', 'message', 'Project does not exist.');
  END IF;

  -- 2. AUTHORIZATION: Confirm caller owns the project
  IF v_project.owner_id != auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED', 'message', 'Only the project owner can reject quotations.');
  END IF;

  -- 3. ELIGIBILITY: Verify project has not already been awarded
  IF v_project.awarded_contractor_id IS NOT NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'PROJECT_ALREADY_AWARDED', 'message', 'Cannot reject quotation: project has already been awarded.');
  END IF;

  -- 4. PESSIMISTIC LOCK: Lock quotation record SECOND in global lock hierarchy
  SELECT id, status
  INTO v_quotation
  FROM public.quotations
  WHERE id = p_quotation_id AND project_id = p_project_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'QUOTATION_NOT_FOUND', 'message', 'Quotation not found for this project.');
  END IF;

  -- 5. ELIGIBILITY: Verify quotation status is active/pending
  IF v_quotation.status NOT IN ('submitted', 'under_review') THEN
    RETURN jsonb_build_object('success', false, 'error', 'INELIGIBLE_STATUS', 'message', 'Only pending quotations can be rejected.');
  END IF;

  -- 6. ATOMIC REJECTION UPDATE
  UPDATE public.quotations
  SET status = 'rejected',
      decided_at = now(),
      rejection_reason = COALESCE(TRIM(p_rejection_reason), 'Homeowner declined quotation terms.'),
      updated_at = now()
  WHERE id = p_quotation_id;

  RETURN jsonb_build_object('success', true, 'quotationId', p_quotation_id, 'status', 'rejected');
END;
$$;

REVOKE ALL ON FUNCTION public.reject_quotation(UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_quotation(UUID, UUID, TEXT) TO authenticated;

-- C. Withdraw Quotation RPC: Secured Contractor Withdrawal
CREATE OR REPLACE FUNCTION public.withdraw_quotation(
  p_quotation_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_contractor_account_id UUID;
  v_current_status TEXT;
BEGIN
  -- Lock quotation row for update
  SELECT cp.account_id, q.status
  INTO v_contractor_account_id, v_current_status
  FROM public.quotations q
  JOIN public.contractor_profiles cp ON cp.id = q.contractor_id
  WHERE q.id = p_quotation_id
  FOR UPDATE OF q;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'QUOTATION_NOT_FOUND', 'message', 'Quotation not found.');
  END IF;

  IF v_contractor_account_id != auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'error', 'UNAUTHORIZED', 'message', 'Only the submitting contractor can withdraw this quotation.');
  END IF;

  IF v_current_status NOT IN ('submitted', 'under_review') THEN
    RETURN jsonb_build_object('success', false, 'error', 'INELIGIBLE_STATUS', 'message', 'Only pending quotations can be withdrawn.');
  END IF;

  UPDATE public.quotations
  SET status = 'withdrawn',
      decided_at = now(),
      rejection_reason = 'Withdrawn by contractor.',
      updated_at = now()
  WHERE id = p_quotation_id;

  RETURN jsonb_build_object('success', true, 'quotationId', p_quotation_id, 'status', 'withdrawn');
END;
$$;

REVOKE ALL ON FUNCTION public.withdraw_quotation(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.withdraw_quotation(UUID) TO authenticated;

-- -----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) POLICIES ON CORE TABLES
-- All cross-table checks rely on SECURITY DEFINER helpers to eliminate recursive RLS.
-- -----------------------------------------------------------------------------

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homeowner_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contractor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;

-- ACCOUNTS POLICIES
CREATE POLICY accounts_manage_own ON public.accounts
  FOR ALL TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- HOMEOWNER PROFILES POLICIES
CREATE POLICY homeowner_manage_own ON public.homeowner_profiles
  FOR ALL TO authenticated
  USING (account_id = auth.uid())
  WITH CHECK (account_id = auth.uid());

-- CONTRACTOR PROFILES POLICIES
CREATE POLICY contractor_manage_own ON public.contractor_profiles
  FOR ALL TO authenticated
  USING (account_id = auth.uid())
  WITH CHECK (account_id = auth.uid());

CREATE POLICY contractor_awarded_select ON public.contractor_profiles
  FOR SELECT TO authenticated
  USING (public.is_contractor_awarded_by_current_user(id));

-- PROJECTS POLICIES
CREATE POLICY projects_owner_manage ON public.projects
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY projects_awarded_contractor_select ON public.projects
  FOR SELECT TO authenticated
  USING (public.is_awarded_contractor_for_project(id));

-- QUOTATIONS POLICIES (Operation-Specific & Non-Recursive)
CREATE POLICY quotations_select_homeowner ON public.quotations
  FOR SELECT TO authenticated
  USING (public.is_project_owner(project_id));

CREATE POLICY quotations_select_contractor ON public.quotations
  FOR SELECT TO authenticated
  USING (public.is_contractor_profile_owner(contractor_id));

CREATE POLICY quotations_insert_contractor ON public.quotations
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_contractor_profile_owner(contractor_id) AND
    public.is_project_open_for_bidding(project_id) AND
    NOT public.is_project_owner(project_id) AND
    status = 'submitted'
  );

CREATE POLICY quotations_contractor_update_terms ON public.quotations
  FOR UPDATE TO authenticated
  USING (
    public.is_contractor_profile_owner(contractor_id) AND
    status IN ('submitted', 'under_review')
  )
  WITH CHECK (
    public.is_contractor_profile_owner(contractor_id) AND
    status IN ('submitted', 'under_review')
  );

-- -----------------------------------------------------------------------------
-- 9. PERMISSIONS & COLUMN-LEVEL GRANTS
-- -----------------------------------------------------------------------------

-- Grants for views
GRANT USAGE ON SCHEMA public TO authenticated, anon;
GRANT SELECT ON public.marketplace_projects TO authenticated;
GRANT SELECT ON public.contractor_directory TO authenticated, anon;

-- Table CRUD grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.homeowner_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contractor_profiles TO authenticated;

-- PRIVILEGE LOCKDOWN ON projects:
-- Direct table-level UPDATE is completely revoked.
-- Homeowners are granted UPDATE strictly on authorized project-editing columns.
-- awarded_contractor_id is completely excluded from UPDATE grants to prevent unauthorized awards.
-- Only accept_quotation() RPC may assign awarded_contractor_id.
GRANT SELECT, INSERT, DELETE ON public.projects TO authenticated;
REVOKE UPDATE ON public.projects FROM authenticated, anon;
GRANT UPDATE (
  name,
  client_name,
  description,
  status,
  target_completion_date,
  house_type,
  architectural_style,
  target_budget,
  currency_code,
  currency_symbol,
  currency_name,
  address,
  plot_details,
  floors,
  visibility,
  published_at,
  updated_at
) ON public.projects TO authenticated;

-- Table grants on quotations
GRANT SELECT, INSERT ON public.quotations TO authenticated;

-- COLUMN-LEVEL PRIVILEGE LOCKDOWN ON quotations:
-- Direct UPDATE is restricted to proposal terms. Decision metadata (status, decided_at, rejection_reason)
-- CANNOT be modified via direct table updates by any user.
REVOKE UPDATE ON public.quotations FROM authenticated, anon;
GRANT UPDATE (
  total_amount,
  estimated_duration_weeks,
  scope_of_work,
  materials_description,
  items,
  terms_and_exclusions,
  updated_at
) ON public.quotations TO authenticated;
