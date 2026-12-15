-- Additive workflow support for learner ownership, responses, analytics and administration.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended')),
  ADD COLUMN IF NOT EXISTS suspension_reason TEXT,
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS suspended_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS profiles_account_status_idx
  ON public.profiles (account_status);

CREATE TABLE IF NOT EXISTS public.featured_instructors (
  instructor_profile_id UUID PRIMARY KEY
    REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT featured_instructors_valid_window
    CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS featured_instructors_order_idx
  ON public.featured_instructors (display_order, created_at DESC);

CREATE TABLE IF NOT EXISTS public.instructor_profile_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_profile_id UUID NOT NULL
    REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  viewer_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS instructor_profile_views_profile_date_idx
  ON public.instructor_profile_views (instructor_profile_id, viewed_at DESC);

CREATE OR REPLACE FUNCTION public.create_learner_requirement(
  p_learner_user_id UUID,
  p_display_name TEXT,
  p_city TEXT,
  p_mode TEXT,
  p_subjects TEXT[],
  p_headline TEXT,
  p_description TEXT,
  p_budget_amount NUMERIC,
  p_budget_frequency TEXT,
  p_unlock_cost NUMERIC,
  p_preferred_timings TEXT,
  p_level TEXT,
  p_contact_full_name TEXT,
  p_contact_phone TEXT,
  p_contact_email TEXT,
  p_contact_preferences TEXT[],
  p_skill_ids UUID[]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_requirement_id UUID;
  v_valid_count INTEGER;
  v_unlock_cost NUMERIC(10, 1);
  v_category_unlock_cost NUMERIC(10, 1);
BEGIN
  IF p_learner_user_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_learner_user_id AND account_status = 'active'
  ) THEN
    RAISE EXCEPTION 'Learner account is unavailable';
  END IF;

  IF p_mode NOT IN ('Online', 'In-Person', 'Hybrid') THEN
    RAISE EXCEPTION 'Invalid teaching mode';
  END IF;

  IF p_budget_frequency NOT IN ('Per Hour', 'Per Month', 'Fixed Project') THEN
    RAISE EXCEPTION 'Invalid budget frequency';
  END IF;

  IF p_budget_amount IS NULL OR p_budget_amount <= 0
    OR p_unlock_cost IS NULL OR p_unlock_cost <= 0 THEN
    RAISE EXCEPTION 'Budget and unlock cost must be greater than zero';
  END IF;

  IF p_subjects IS NULL OR CARDINALITY(p_subjects) = 0
    OR NULLIF(BTRIM(p_headline), '') IS NULL
    OR NULLIF(BTRIM(p_description), '') IS NULL
    OR NULLIF(BTRIM(p_contact_full_name), '') IS NULL
    OR NULLIF(BTRIM(p_contact_phone), '') IS NULL
    OR NULLIF(BTRIM(p_contact_email), '') IS NULL THEN
    RAISE EXCEPTION 'Required learner requirement fields are missing';
  END IF;

  IF p_contact_preferences IS NULL
    OR CARDINALITY(p_contact_preferences) = 0
    OR EXISTS (
      SELECT 1 FROM UNNEST(p_contact_preferences) AS preference(value)
      WHERE preference.value NOT IN ('phone', 'email', 'whatsapp')
    ) THEN
    RAISE EXCEPTION 'Select at least one valid contact preference';
  END IF;

  IF p_skill_ids IS NOT NULL AND CARDINALITY(p_skill_ids) > 0 THEN
    SELECT COUNT(DISTINCT id) INTO v_valid_count
    FROM public.learning_skills
    WHERE id = ANY(p_skill_ids) AND is_active;

    IF v_valid_count <> CARDINALITY(p_skill_ids) THEN
      RAISE EXCEPTION 'One or more selected skills are unavailable';
    END IF;
  END IF;

  v_unlock_cost := p_unlock_cost;
  IF p_skill_ids IS NOT NULL AND CARDINALITY(p_skill_ids) > 0 THEN
    SELECT pricing.unlock_cost INTO v_category_unlock_cost
    FROM UNNEST(p_skill_ids) WITH ORDINALITY AS selected(skill_id, position)
    JOIN public.learning_skills AS skill ON skill.id = selected.skill_id
    JOIN public.category_lead_pricing AS pricing
      ON pricing.category_id = skill.category_id
    ORDER BY selected.position
    LIMIT 1;

    IF v_category_unlock_cost IS NOT NULL THEN
      v_unlock_cost := v_category_unlock_cost;
    END IF;
  END IF;

  INSERT INTO public.student_requests (
    learner_user_id,
    contact_preferences,
    student_display_name,
    city,
    mode,
    subjects,
    headline,
    description,
    budget_amount,
    budget_frequency,
    unlock_cost,
    preferred_timings,
    level
  ) VALUES (
    p_learner_user_id,
    p_contact_preferences,
    p_display_name,
    p_city,
    p_mode,
    p_subjects,
    BTRIM(p_headline),
    BTRIM(p_description),
    p_budget_amount,
    p_budget_frequency,
    v_unlock_cost,
    COALESCE(NULLIF(BTRIM(p_preferred_timings), ''), 'Flexible evenings & weekends'),
    COALESCE(NULLIF(BTRIM(p_level), ''), 'Custom')
  )
  RETURNING id INTO v_requirement_id;

  INSERT INTO public.student_private_contacts (request_id, full_name, phone, email)
  VALUES (
    v_requirement_id,
    BTRIM(p_contact_full_name),
    BTRIM(p_contact_phone),
    BTRIM(p_contact_email)
  );

  IF p_skill_ids IS NOT NULL AND CARDINALITY(p_skill_ids) > 0 THEN
    INSERT INTO public.requirement_skills (requirement_id, skill_id, is_primary)
    SELECT v_requirement_id, selected.skill_id, selected.position = 1
    FROM UNNEST(p_skill_ids) WITH ORDINALITY AS selected(skill_id, position);
  END IF;

  RETURN v_requirement_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_to_learning_requirement(
  p_user_id UUID,
  p_requirement_id UUID,
  p_message TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_instructor_profile_id UUID;
  v_learner_user_id UUID;
  v_response_id UUID;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_user_id AND role = 'tutor' AND account_status = 'active'
  ) THEN
    RAISE EXCEPTION 'Active instructor account required';
  END IF;

  SELECT id INTO v_instructor_profile_id
  FROM public.tutor_profiles
  WHERE user_id = p_user_id;

  IF v_instructor_profile_id IS NULL THEN
    RAISE EXCEPTION 'Instructor profile not found';
  END IF;

  SELECT learner_user_id INTO v_learner_user_id
  FROM public.student_requests
  WHERE id = p_requirement_id AND status = 'open'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Open learner requirement not found';
  END IF;

  IF v_learner_user_id = p_user_id THEN
    RAISE EXCEPTION 'You cannot respond to your own requirement';
  END IF;

  IF NULLIF(BTRIM(p_message), '') IS NULL OR LENGTH(BTRIM(p_message)) > 2000 THEN
    RAISE EXCEPTION 'Response message must be between 1 and 2000 characters';
  END IF;

  INSERT INTO public.requirement_responses (
    requirement_id,
    instructor_profile_id,
    message
  ) VALUES (
    p_requirement_id,
    v_instructor_profile_id,
    BTRIM(p_message)
  )
  ON CONFLICT (requirement_id, instructor_profile_id)
  DO UPDATE SET
    message = EXCLUDED.message,
    status = 'pending',
    updated_at = NOW()
  WHERE requirement_responses.status IN ('pending', 'declined', 'withdrawn')
  RETURNING id INTO v_response_id;

  IF v_response_id IS NULL THEN
    RAISE EXCEPTION 'This response has already been accepted';
  END IF;

  IF v_learner_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, notification_type, title, body, payload)
    VALUES (
      v_learner_user_id,
      'instructor_response',
      'A new instructor responded',
      'An instructor responded to your learning requirement.',
      JSONB_BUILD_OBJECT('requirement_id', p_requirement_id, 'response_id', v_response_id)
    );
  END IF;

  RETURN v_response_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_learning_response(
  p_learner_user_id UUID,
  p_response_id UUID,
  p_decision TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_instructor_user_id UUID;
  v_requirement_id UUID;
BEGIN
  IF p_decision NOT IN ('accepted', 'declined') THEN
    RAISE EXCEPTION 'Invalid response decision';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_learner_user_id AND role = 'student' AND account_status = 'active'
  ) THEN
    RAISE EXCEPTION 'Active learner account required';
  END IF;

  SELECT response.requirement_id, tutor.user_id
    INTO v_requirement_id, v_instructor_user_id
  FROM public.requirement_responses AS response
  JOIN public.student_requests AS requirement
    ON requirement.id = response.requirement_id
  JOIN public.tutor_profiles AS tutor
    ON tutor.id = response.instructor_profile_id
  WHERE response.id = p_response_id
    AND requirement.learner_user_id = p_learner_user_id
    AND response.status = 'pending'
  FOR UPDATE OF response;

  IF v_requirement_id IS NULL THEN
    RAISE EXCEPTION 'Pending response not found for this learner';
  END IF;

  UPDATE public.requirement_responses
  SET status = p_decision, updated_at = NOW()
  WHERE id = p_response_id;

  IF p_decision = 'accepted' THEN
    UPDATE public.requirement_responses
    SET status = 'declined', updated_at = NOW()
    WHERE requirement_id = v_requirement_id
      AND id <> p_response_id
      AND status = 'pending';
  END IF;

  INSERT INTO public.notifications (user_id, notification_type, title, body, payload)
  VALUES (
    v_instructor_user_id,
    'learner_response_decision',
    CASE WHEN p_decision = 'accepted' THEN 'Your response was accepted' ELSE 'Your response was declined' END,
    CASE WHEN p_decision = 'accepted' THEN 'The learner accepted your response.' ELSE 'The learner declined your response.' END,
    JSONB_BUILD_OBJECT('requirement_id', v_requirement_id, 'response_id', p_response_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_learner_requirement(
  UUID, TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, NUMERIC, TEXT, NUMERIC,
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], UUID[]
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_learner_requirement(
  UUID, TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, NUMERIC, TEXT, NUMERIC,
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], UUID[]
) TO service_role;

REVOKE ALL ON FUNCTION public.respond_to_learning_requirement(UUID, UUID, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_learning_requirement(UUID, UUID, TEXT)
  TO service_role;

REVOKE ALL ON FUNCTION public.update_learning_response(UUID, UUID, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_learning_response(UUID, UUID, TEXT)
  TO service_role;

ALTER TABLE public.featured_instructors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instructor_profile_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.featured_instructors, public.instructor_profile_views
  FROM anon, authenticated;
GRANT ALL ON TABLE public.featured_instructors, public.instructor_profile_views
  TO service_role;
