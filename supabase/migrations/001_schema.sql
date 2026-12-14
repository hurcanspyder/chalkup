-- Chalkup PostgreSQL Schema (Initial Demo Workspace)
-- Precision: Credit balances and transaction amounts use NUMERIC(10, 1)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. User Profiles (the seed migration supplies the legacy demo profiles)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT '11111111-1111-4111-8111-111111111101',
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'tutor',
  credits_balance NUMERIC(10, 1) NOT NULL DEFAULT 150.0 CHECK (credits_balance >= 0.0),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Public Tutor Profiles
CREATE TABLE IF NOT EXISTS public.tutor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  headline TEXT NOT NULL,
  bio TEXT NOT NULL,
  education TEXT NOT NULL,
  subjects TEXT[] NOT NULL DEFAULT '{}',
  hourly_fee NUMERIC(10, 1) NOT NULL CHECK (hourly_fee > 0),
  teaching_mode TEXT NOT NULL CHECK (teaching_mode IN ('Online', 'In-Person', 'Both')),
  city TEXT NOT NULL,
  availability TEXT NOT NULL,
  years_experience INTEGER NOT NULL DEFAULT 1,
  rating NUMERIC(3, 2) NOT NULL DEFAULT 4.90,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  languages TEXT[] NOT NULL DEFAULT '{"English", "Hindi"}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tutor Reviews
CREATE TABLE IF NOT EXISTS public.tutor_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  reviewer_name TEXT NOT NULL,
  reviewer_context TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Public Student Job Board Requirements
CREATE TABLE IF NOT EXISTS public.student_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_display_name TEXT NOT NULL,
  city TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('Online', 'In-Person', 'Hybrid')),
  subjects TEXT[] NOT NULL DEFAULT '{}',
  headline TEXT NOT NULL,
  description TEXT NOT NULL,
  budget_amount NUMERIC(10, 1) NOT NULL CHECK (budget_amount > 0),
  budget_frequency TEXT NOT NULL CHECK (budget_frequency IN ('Per Hour', 'Per Month', 'Fixed Project')),
  unlock_cost NUMERIC(10, 1) NOT NULL CHECK (unlock_cost > 0),
  preferred_timings TEXT NOT NULL DEFAULT 'Flexible evenings & weekends',
  level TEXT NOT NULL DEFAULT 'Intermediate',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Protected Student Private Contacts (NEVER exposed via direct anon SELECT)
CREATE TABLE IF NOT EXISTS public.student_private_contacts (
  request_id UUID PRIMARY KEY REFERENCES public.student_requests(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Unlocked Contacts Ledger (prevents duplicate charges)
CREATE TABLE IF NOT EXISTS public.unlocked_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_id UUID NOT NULL REFERENCES public.student_requests(id) ON DELETE CASCADE,
  credits_spent NUMERIC(10, 1) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_tutor_request_unlock UNIQUE (tutor_id, request_id)
);

-- 7. Credit Wallet Transactions
CREATE TABLE IF NOT EXISTS public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('credit_purchase', 'lead_unlock', 'bonus', 'refund')),
  amount_credits NUMERIC(10, 1) NOT NULL,
  amount_inr NUMERIC(10, 1) NOT NULL DEFAULT 0.0,
  pack_name TEXT,
  description TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Student-to-Tutor Direct Inquiries ("Request This Tutor")
CREATE TABLE IF NOT EXISTS public.tutor_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  student_phone TEXT NOT NULL,
  preferred_mode TEXT NOT NULL DEFAULT 'Online',
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Private contacts are server-protected. Migration 003 restricts browser table access
-- and connects newly registered profiles to Supabase Auth users.
ALTER TABLE public.student_private_contacts ENABLE ROW LEVEL SECURITY;

-- Atomic RPC: Unlock Student Contact
CREATE OR REPLACE FUNCTION public.unlock_student_contact(
  p_tutor_id UUID,
  p_request_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unlock_cost NUMERIC(10, 1);
  v_headline TEXT;
  v_balance NUMERIC(10, 1);
  v_new_balance NUMERIC(10, 1);
  v_existing_unlock UUID;
  v_contact RECORD;
BEGIN
  -- 1. Check if already unlocked (idempotent, no double charge)
  SELECT id INTO v_existing_unlock
  FROM public.unlocked_contacts
  WHERE tutor_id = p_tutor_id AND request_id = p_request_id;

  IF v_existing_unlock IS NOT NULL THEN
    SELECT full_name, phone, email INTO v_contact
    FROM public.student_private_contacts
    WHERE request_id = p_request_id;

    SELECT credits_balance INTO v_balance
    FROM public.profiles
    WHERE id = p_tutor_id;

    RETURN jsonb_build_object(
      'status', 'already_unlocked',
      'credits_spent', 0.0,
      'new_balance', v_balance,
      'contact', jsonb_build_object(
        'full_name', v_contact.full_name,
        'phone', v_contact.phone,
        'email', v_contact.email
      )
    );
  END IF;

  -- 2. Fetch request cost
  SELECT unlock_cost, headline INTO v_unlock_cost, v_headline
  FROM public.student_requests
  WHERE id = p_request_id;

  IF v_unlock_cost IS NULL THEN
    RAISE EXCEPTION 'Student requirement not found';
  END IF;

  -- 3. Lock profile row and check balance
  SELECT credits_balance INTO v_balance
  FROM public.profiles
  WHERE id = p_tutor_id
  FOR UPDATE;

  IF v_balance IS NULL THEN
    RAISE EXCEPTION 'Tutor profile not found';
  END IF;

  IF v_balance < v_unlock_cost THEN
    RETURN jsonb_build_object(
      'status', 'insufficient_credits',
      'required', v_unlock_cost,
      'balance', v_balance
    );
  END IF;

  -- 4. Deduct credits atomically
  v_new_balance := ROUND(v_balance - v_unlock_cost, 1);

  UPDATE public.profiles
  SET credits_balance = v_new_balance,
      updated_at = NOW()
  WHERE id = p_tutor_id;

  -- 5. Insert unlock record
  INSERT INTO public.unlocked_contacts (tutor_id, request_id, credits_spent)
  VALUES (p_tutor_id, p_request_id, v_unlock_cost);

  -- 6. Log ledger transaction
  INSERT INTO public.credit_transactions (
    user_id, type, amount_credits, amount_inr, description, status
  ) VALUES (
    p_tutor_id,
    'lead_unlock',
    -v_unlock_cost,
    0.0,
    'Unlocked contact for: ' || LEFT(v_headline, 80),
    'completed'
  );

  -- 7. Return revealed private contact
  SELECT full_name, phone, email INTO v_contact
  FROM public.student_private_contacts
  WHERE request_id = p_request_id;

  RETURN jsonb_build_object(
    'status', 'unlocked',
    'credits_spent', v_unlock_cost,
    'new_balance', v_new_balance,
    'contact', jsonb_build_object(
      'full_name', v_contact.full_name,
      'phone', v_contact.phone,
      'email', v_contact.email
    )
  );
END;
$$;

-- Atomic RPC: Record Credit Purchase
CREATE OR REPLACE FUNCTION public.record_credit_purchase(
  p_user_id UUID,
  p_credits NUMERIC(10, 1),
  p_amount_inr NUMERIC(10, 1),
  p_pack_name TEXT,
  p_order_id TEXT,
  p_payment_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_tx UUID;
  v_new_balance NUMERIC(10, 1);
BEGIN
  IF p_payment_id IS NOT NULL THEN
    SELECT id INTO v_existing_tx
    FROM public.credit_transactions
    WHERE razorpay_payment_id = p_payment_id AND status = 'completed';

    IF v_existing_tx IS NOT NULL THEN
      SELECT credits_balance INTO v_new_balance FROM public.profiles WHERE id = p_user_id;
      RETURN jsonb_build_object('status', 'already_recorded', 'new_balance', v_new_balance);
    END IF;
  END IF;

  UPDATE public.profiles
  SET credits_balance = ROUND(credits_balance + p_credits, 1),
      updated_at = NOW()
  WHERE id = p_user_id
  RETURNING credits_balance INTO v_new_balance;

  INSERT INTO public.credit_transactions (
    user_id, type, amount_credits, amount_inr, pack_name, description, razorpay_order_id, razorpay_payment_id, status
  ) VALUES (
    p_user_id,
    'credit_purchase',
    p_credits,
    p_amount_inr,
    p_pack_name,
    'Purchased ' || p_pack_name || ' (' || p_credits || ' Credits for ₹' || p_amount_inr || ')',
    p_order_id,
    p_payment_id,
    'completed'
  );

  RETURN jsonb_build_object('status', 'credited', 'new_balance', v_new_balance);
END;
$$;

-- Storage Bucket for Tutor Avatars (Open upload/read — no RBAC)
INSERT INTO storage.buckets (id, name, public)
VALUES ('tutor-avatars', 'tutor-avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public avatar read" ON storage.objects;
CREATE POLICY "Public avatar read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'tutor-avatars');

DROP POLICY IF EXISTS "Authenticated avatar upload" ON storage.objects;
DROP POLICY IF EXISTS "Public avatar upload" ON storage.objects;
CREATE POLICY "Public avatar upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'tutor-avatars');
