BEGIN;

-- Remove requirements and their related contact/response data.
DELETE FROM public.student_requests;

-- Delete all login accounts, then any remaining demo profiles.
DELETE FROM auth.users;
DELETE FROM public.profiles;

COMMIT;


