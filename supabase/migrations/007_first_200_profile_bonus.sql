CREATE TABLE IF NOT EXISTS public.profile_creation_promotions (
  promotion_key TEXT PRIMARY KEY,
  max_awards INTEGER NOT NULL CHECK (max_awards > 0),
  awarded_count INTEGER NOT NULL DEFAULT 0
    CHECK (awarded_count >= 0 AND awarded_count <= max_awards),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.profile_creation_promotions (
  promotion_key,
  max_awards
) VALUES (
  'first_200_tutor_profiles_120_credits',
  200
)
ON CONFLICT (promotion_key) DO NOTHING;

ALTER TABLE public.profile_creation_promotions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profile_creation_promotions FROM PUBLIC, anon, authenticated;

CREATE UNIQUE INDEX IF NOT EXISTS credit_transactions_first_profile_bonus_user_idx
  ON public.credit_transactions (user_id)
  WHERE type = 'bonus'
    AND pack_name = 'first_200_tutor_profiles_120_credits'
    AND status = 'completed';

CREATE OR REPLACE FUNCTION public.award_profile_creation_bonus(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_promotion public.profile_creation_promotions%ROWTYPE;
  v_profile_created_at TIMESTAMPTZ;
  v_balance NUMERIC(10, 1);
  v_new_balance NUMERIC(10, 1);
  v_existing_transaction UUID;
BEGIN
  SELECT *
  INTO v_promotion
  FROM public.profile_creation_promotions
  WHERE promotion_key = 'first_200_tutor_profiles_120_credits'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile creation promotion is not configured';
  END IF;

  SELECT created_at
  INTO v_profile_created_at
  FROM public.tutor_profiles
  WHERE user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Instructor profile not found';
  END IF;

  SELECT credits_balance
  INTO v_balance
  FROM public.profiles
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account profile not found';
  END IF;

  SELECT id
  INTO v_existing_transaction
  FROM public.credit_transactions
  WHERE user_id = p_user_id
    AND type = 'bonus'
    AND pack_name = v_promotion.promotion_key
    AND status = 'completed';

  IF v_existing_transaction IS NOT NULL THEN
    RETURN JSONB_BUILD_OBJECT(
      'status', 'already_awarded',
      'new_balance', v_balance
    );
  END IF;

  IF v_profile_created_at < v_promotion.starts_at THEN
    RETURN JSONB_BUILD_OBJECT(
      'status', 'not_eligible',
      'new_balance', v_balance
    );
  END IF;

  IF v_promotion.awarded_count >= v_promotion.max_awards THEN
    RETURN JSONB_BUILD_OBJECT(
      'status', 'campaign_full',
      'new_balance', v_balance
    );
  END IF;

  UPDATE public.profiles
  SET credits_balance = ROUND(credits_balance + 120.0, 1),
      updated_at = NOW()
  WHERE id = p_user_id
    AND role = 'tutor'
    AND account_status = 'active'
  RETURNING credits_balance INTO v_new_balance;

  IF v_new_balance IS NULL THEN
    RAISE EXCEPTION 'An active instructor account is required for this bonus';
  END IF;

  INSERT INTO public.credit_transactions (
    user_id,
    type,
    amount_credits,
    amount_inr,
    pack_name,
    description,
    status
  ) VALUES (
    p_user_id,
    'bonus',
    120.0,
    0.0,
    v_promotion.promotion_key,
    'First 200 instructor profile creation bonus',
    'completed'
  );

  UPDATE public.profile_creation_promotions
  SET awarded_count = awarded_count + 1
  WHERE promotion_key = v_promotion.promotion_key;

  RETURN JSONB_BUILD_OBJECT(
    'status', 'awarded',
    'new_balance', v_new_balance
  );
END;
$$;

REVOKE ALL ON FUNCTION public.award_profile_creation_bonus(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.award_profile_creation_bonus(UUID) TO service_role;
