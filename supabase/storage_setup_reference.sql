-- =============================================================================
-- OLTREX — Supabase Storage Bucket & Policies Reference
-- File: supabase/storage_setup_reference.sql
--
-- Purpose:
--   Reference definitions for the `project-attachments` bucket and its 6 RLS
--   policies on `storage.objects`.
--
--   Do NOT run this file as a standard SQL Editor migration if your role is not
--   the owner of `storage.objects` (which causes PostgreSQL error 42501).
--   Instead, create the bucket and these 6 policies through:
--   Supabase Dashboard -> Storage -> Policies.
--
-- Prerequisites:
--   Run `supabase/migrations/20261124170000_oltrex_mvp_schema.sql` first so
--   `public.can_access_project_attachment(TEXT, TEXT)`, `public.is_project_owner(UUID)`,
--   `public.has_contractor_profile()`, and `public.is_awarded_contractor_for_project(UUID)`
--   exist.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Bucket Configuration (Create via Supabase Dashboard -> Storage -> New Bucket)
-- -----------------------------------------------------------------------------
--   Name / ID : project-attachments
--   Public    : false (Private bucket)

INSERT INTO storage.buckets (id, name, public)
VALUES ('project-attachments', 'project-attachments', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- -----------------------------------------------------------------------------
-- 2. Six Storage Policies on `storage.objects`
--    Configure via: Supabase Dashboard -> Storage -> Policies -> project-attachments
-- -----------------------------------------------------------------------------

-- Policy 1: storage_owner_select (Operation: SELECT, Target role: authenticated)
CREATE POLICY storage_owner_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'project-attachments' AND
    (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND
    public.can_access_project_attachment(
      (storage.foldername(name))[1],
      (storage.foldername(name))[2]
    ) AND
    public.is_project_owner(((storage.foldername(name))[1])::uuid)
  );

-- Policy 2: storage_owner_insert (Operation: INSERT, Target role: authenticated)
CREATE POLICY storage_owner_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'project-attachments' AND
    (storage.foldername(name))[2] IN ('public', 'private') AND
    (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND
    public.is_project_owner(((storage.foldername(name))[1])::uuid)
  );

-- Policy 3: storage_owner_update (Operation: UPDATE, Target role: authenticated)
CREATE POLICY storage_owner_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'project-attachments' AND
    (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND
    public.is_project_owner(((storage.foldername(name))[1])::uuid)
  )
  WITH CHECK (
    bucket_id = 'project-attachments' AND
    (storage.foldername(name))[2] IN ('public', 'private') AND
    (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND
    public.is_project_owner(((storage.foldername(name))[1])::uuid)
  );

-- Policy 4: storage_owner_delete (Operation: DELETE, Target role: authenticated)
CREATE POLICY storage_owner_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'project-attachments' AND
    (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND
    public.is_project_owner(((storage.foldername(name))[1])::uuid)
  );

-- Policy 5: storage_contractor_public_select (Operation: SELECT, Target role: authenticated)
CREATE POLICY storage_contractor_public_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'project-attachments' AND
    (storage.foldername(name))[2] = 'public' AND
    (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND
    public.can_access_project_attachment(
      (storage.foldername(name))[1],
      'public'
    ) AND
    public.has_contractor_profile()
  );

-- Policy 6: storage_contractor_private_select (Operation: SELECT, Target role: authenticated)
CREATE POLICY storage_contractor_private_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'project-attachments' AND
    (storage.foldername(name))[2] = 'private' AND
    (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' AND
    public.can_access_project_attachment(
      (storage.foldername(name))[1],
      'private'
    ) AND
    public.is_awarded_contractor_for_project(((storage.foldername(name))[1])::uuid)
  );
