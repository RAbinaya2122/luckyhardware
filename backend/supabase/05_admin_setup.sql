-- ============================================================================
-- Lucky Hardwares - Phase 5: Admin User Setup
-- Step 1: In Supabase Dashboard -> Authentication -> Users -> Add User,
--         create your admin account with email & password (enable Auto Confirm).
-- Step 2: Replace 'admin@luckyhardwares.com' below with that exact email
--         and run this query in Supabase SQL Editor.
-- ============================================================================

INSERT INTO public.admin_profiles (id, email, full_name, role)
SELECT id, email, 'Lucky Hardwares Admin', 'admin'
FROM auth.users
WHERE email = 'admin@luckyhardwares.com'
ON CONFLICT (id) DO UPDATE
SET role = 'admin',
    email = EXCLUDED.email;
