-- =============================================================================
-- OLTREX MARKETPLACE & QUOTATION UPGRADE MIGRATION (REDUCED)
-- File: supabase/migrations/20261127123000_oltrex_quotation_marketplace_upgrade.sql
-- Scope:
--   1. Extend public.quotations with independent proposed budget, duration unit,
--      and labour availability JSONB (preserving legacy total_amount & weeks).
--   2. Add public.quotation_requests table + RLS + column grants + RPC + trigger.
--   (Direct-contact columns, view fields, and contact RPCs intentionally omitted.)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. EXTEND PUBLIC.QUOTATIONS
-- -----------------------------------------------------------------------------
ALTER TABLE public.quotations
  ADD COLUMN IF NOT EXISTS contractor_proposed_budget NUMERIC(15, 2),
  ADD COLUMN IF NOT EXISTS estimated_duration_value INT,
  ADD COLUMN IF NOT EXISTS estimated_duration_unit TEXT,
  ADD COLUMN IF NOT EXISTS labour_availability JSONB NOT NULL DEFAULT '[]'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_quotations_proposed_budget_pos'
  ) THEN
    ALTER TABLE public.quotations
      ADD CONSTRAINT chk_quotations_proposed_budget_pos
      CHECK (contractor_proposed_budget IS NULL OR contractor_proposed_budget > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_quotations_duration_value_pos'
  ) THEN
    ALTER TABLE public.quotations
      ADD CONSTRAINT chk_quotations_duration_value_pos
      CHECK (estimated_duration_value IS NULL OR estimated_duration_value > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_quotations_duration_unit_valid'
  ) THEN
    ALTER TABLE public.quotations
      ADD CONSTRAINT chk_quotations_duration_unit_valid
      CHECK (estimated_duration_unit IS NULL OR estimated_duration_unit IN ('weeks', 'months'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_quotations_labour_is_array'
  ) THEN
    ALTER TABLE public.quotations
      ADD CONSTRAINT chk_quotations_labour_is_array
      CHECK (jsonb_typeof(labour_availability) = 'array');
  END IF;
END $$;

-- Grant UPDATE strictly on the new proposal-term columns (never status or decision columns)
GRANT UPDATE (
  contractor_proposed_budget,
  estimated_duration_value,
  estimated_duration_unit,
  labour_availability
) ON public.quotations TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. QUOTATION REQUESTS TABLE (HOMEOWNER -> CONTRACTOR)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quotation_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  homeowner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contractor_id UUID NOT NULL REFERENCES public.contractor_profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'quotation_submitted', 'cancelled')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_project_contractor_request UNIQUE (project_id, contractor_id)
);

CREATE INDEX IF NOT EXISTS idx_quotation_requests_project
  ON public.quotation_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_quotation_requests_contractor
  ON public.quotation_requests(contractor_id);
CREATE INDEX IF NOT EXISTS idx_quotation_requests_homeowner
  ON public.quotation_requests(homeowner_id);

ALTER TABLE public.quotation_requests ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  DROP POLICY IF EXISTS qr_homeowner_select ON public.quotation_requests;
  DROP POLICY IF EXISTS qr_contractor_select ON public.quotation_requests;
  DROP POLICY IF EXISTS qr_homeowner_insert ON public.quotation_requests;
  DROP POLICY IF EXISTS qr_contractor_update_submitted ON public.quotation_requests;
  DROP POLICY IF EXISTS qr_homeowner_cancel ON public.quotation_requests;
END $$;

CREATE POLICY qr_homeowner_select ON public.quotation_requests
  FOR SELECT TO authenticated
  USING (homeowner_id = auth.uid() AND public.is_project_owner(project_id));

CREATE POLICY qr_contractor_select ON public.quotation_requests
  FOR SELECT TO authenticated
  USING (public.is_contractor_profile_owner(contractor_id));

CREATE POLICY qr_homeowner_insert ON public.quotation_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    homeowner_id = auth.uid() AND
    public.is_project_owner(project_id) AND
    public.is_project_open_for_bidding(project_id) AND
    NOT public.is_contractor_profile_owner(contractor_id) AND
    status = 'requested'
  );

CREATE POLICY qr_homeowner_cancel ON public.quotation_requests
  FOR UPDATE TO authenticated
  USING (homeowner_id = auth.uid() AND public.is_project_owner(project_id) AND status = 'requested')
  WITH CHECK (homeowner_id = auth.uid() AND public.is_project_owner(project_id) AND status = 'cancelled');

GRANT SELECT, INSERT ON public.quotation_requests TO authenticated;
REVOKE UPDATE ON public.quotation_requests FROM authenticated, anon;
GRANT UPDATE (status, updated_at) ON public.quotation_requests TO authenticated;

-- Secured RPC for multi-project quotation requests with strict ownership, eligibility, and anti-self-dealing checks
CREATE OR REPLACE FUNCTION public.request_contractor_quotations(
  p_contractor_id UUID,
  p_project_ids UUID[]
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_auth_uid UUID;
  v_contractor_account_id UUID;
  v_contractor_is_public BOOLEAN;
  v_pid UUID;
  v_inserted_id UUID;
  v_created_ids UUID[] := '{}';
  v_already_ids UUID[] := '{}';
BEGIN
  v_auth_uid := auth.uid();
  IF v_auth_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to request quotations.';
  END IF;

  IF p_contractor_id IS NULL THEN
    RAISE EXCEPTION 'Target contractor profile ID is required.';
  END IF;

  IF p_project_ids IS NULL OR array_length(p_project_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'At least one eligible published project must be selected.';
  END IF;

  SELECT account_id, is_public
  INTO v_contractor_account_id, v_contractor_is_public
  FROM public.contractor_profiles
  WHERE id = p_contractor_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected contractor profile does not exist.';
  END IF;

  IF NOT COALESCE(v_contractor_is_public, false) THEN
    RAISE EXCEPTION 'Selected contractor profile is not publicly available.';
  END IF;

  IF v_contractor_account_id = v_auth_uid THEN
    RAISE EXCEPTION 'Self-dealing prohibited: you cannot request a quotation from your own contractor profile.';
  END IF;

  FOREACH v_pid IN ARRAY p_project_ids LOOP
    IF NOT public.is_project_owner(v_pid) THEN
      RAISE EXCEPTION 'Permission denied: project % does not belong to your account.', v_pid;
    END IF;

    IF NOT public.is_project_open_for_bidding(v_pid) THEN
      RAISE EXCEPTION 'Project % must be published and open for bidding before requesting a quotation.', v_pid;
    END IF;

    v_inserted_id := NULL;

    INSERT INTO public.quotation_requests (
      project_id,
      homeowner_id,
      contractor_id,
      status,
      requested_at,
      updated_at
    )
    VALUES (
      v_pid,
      v_auth_uid,
      p_contractor_id,
      'requested',
      now(),
      now()
    )
    ON CONFLICT (project_id, contractor_id) DO NOTHING
    RETURNING id INTO v_inserted_id;

    IF v_inserted_id IS NOT NULL THEN
      v_created_ids := array_append(v_created_ids, v_pid);
    ELSE
      v_already_ids := array_append(v_already_ids, v_pid);
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'createdProjectIds', to_jsonb(v_created_ids),
    'alreadyRequestedProjectIds', to_jsonb(v_already_ids)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.request_contractor_quotations(UUID, UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_contractor_quotations(UUID, UUID[]) TO authenticated;

-- Automatically transition matching quotation_requests row to 'quotation_submitted' when quotation is inserted/updated
CREATE OR REPLACE FUNCTION public.sync_quotation_request_on_submit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF NEW.status IN ('submitted', 'under_review', 'accepted') THEN
    UPDATE public.quotation_requests
    SET status = 'quotation_submitted',
        updated_at = now()
    WHERE project_id = NEW.project_id
      AND contractor_id = NEW.contractor_id
      AND status = 'requested';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_quotation_request_on_submit ON public.quotations;
CREATE TRIGGER trg_sync_quotation_request_on_submit
  AFTER INSERT OR UPDATE ON public.quotations
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_quotation_request_on_submit();
