-- 0009_api_grants.sql
-- New Supabase projects don't expose tables to the API without explicit grants.
-- Row Level Security (0002) still decides which rows each user can see or change.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Public catalog data, readable before login
GRANT SELECT ON public.programs, public.subjects, public.topics, public.plans,
  public.platform_settings TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;

-- Keep internal functions closed to clients (must come after the grants above)
REVOKE EXECUTE ON FUNCTION public.submit_exam_attempt_internal(UUID, BOOLEAN)
  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activate_subscription_from_payment(UUID, TEXT, NUMERIC, JSONB, UUID)
  FROM PUBLIC, anon, authenticated;