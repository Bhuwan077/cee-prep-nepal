-- Secure Admin Provisioning Script
-- Run this ONLY in the Supabase SQL Editor (postgres / service role) after the user
-- has registered and verified their email normally.
-- Never grant admin privileges during ordinary client registration.

-- Replace 'admin@ceeprepnepal.com' with the target user's registered email:
UPDATE public.profiles
SET role = 'admin'
WHERE lower(email) = lower('admin@ceeprepnepal.com');

-- Optional audit entry recording initial admin bootstrap:
INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id, new_values, reason)
SELECT
  id,
  'admin_role_provisioned',
  'profiles',
  id::text,
  jsonb_build_object('role', 'admin'),
  'Initial platform administrator provisioning via SQL Editor'
FROM public.profiles
WHERE lower(email) = lower('admin@ceeprepnepal.com');
