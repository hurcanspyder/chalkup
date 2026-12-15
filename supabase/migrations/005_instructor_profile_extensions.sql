ALTER TABLE public.tutor_profiles
  ADD COLUMN IF NOT EXISTS pricing_unit TEXT NOT NULL DEFAULT 'hour'
    CHECK (pricing_unit IN ('hour', 'session')),
  ADD COLUMN IF NOT EXISTS session_duration_minutes INTEGER
    CHECK (
      session_duration_minutes IS NULL OR
      session_duration_minutes BETWEEN 15 AND 480
    );

CREATE OR REPLACE FUNCTION public.replace_instructor_portfolio(
  p_user_id UUID,
  p_items JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_profile_id UUID;
BEGIN
  IF p_items IS NULL OR JSONB_TYPEOF(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Portfolio items must be an array';
  END IF;

  IF JSONB_ARRAY_LENGTH(p_items) > 10 THEN
    RAISE EXCEPTION 'A maximum of 10 portfolio links is allowed';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM JSONB_ARRAY_ELEMENTS(p_items) AS item(value)
    WHERE COALESCE(item.value ->> 'media_type', '') NOT IN ('image', 'video')
      OR COALESCE(item.value ->> 'external_url', '') !~* '^https://'
      OR LENGTH(item.value ->> 'external_url') > 2048
  ) THEN
    RAISE EXCEPTION 'Portfolio entries must have a valid media type and HTTPS URL';
  END IF;

  SELECT id INTO v_profile_id
  FROM public.tutor_profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Instructor profile not found';
  END IF;

  DELETE FROM public.instructor_portfolio_items
  WHERE instructor_profile_id = v_profile_id;

  INSERT INTO public.instructor_portfolio_items (
    instructor_profile_id,
    media_type,
    external_url,
    caption,
    display_order
  )
  SELECT
    v_profile_id,
    item.value ->> 'media_type',
    item.value ->> 'external_url',
    NULLIF(BTRIM(item.value ->> 'caption'), ''),
    (item.ordinality - 1)::INTEGER
  FROM JSONB_ARRAY_ELEMENTS(p_items) WITH ORDINALITY AS item(value, ordinality);
END;
$$;

REVOKE ALL ON FUNCTION public.replace_instructor_portfolio(UUID, JSONB)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_instructor_portfolio(UUID, JSONB)
  TO service_role;
