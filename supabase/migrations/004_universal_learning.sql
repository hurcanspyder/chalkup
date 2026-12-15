-- Additive schema foundation for the universal learning marketplace.
-- Existing subjects arrays, request rows, ratings, and credit prices remain in place.

CREATE TABLE IF NOT EXISTS public.learning_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.learning_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.learning_categories(id) ON DELETE RESTRICT,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT learning_skills_category_slug_unique UNIQUE (category_id, slug)
);

INSERT INTO public.learning_categories (slug, name, display_order)
VALUES
  ('academic-learning', 'Academic Learning', 1),
  ('music-performing-arts', 'Music and Performing Arts', 2),
  ('sports-fitness', 'Sports and Fitness', 3),
  ('lifestyle-hobbies', 'Lifestyle and Hobbies', 4),
  ('languages-communication', 'Languages and Communication', 5),
  ('professional-digital-skills', 'Professional and Digital Skills', 6)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    display_order = EXCLUDED.display_order,
    updated_at = NOW();

INSERT INTO public.learning_skills (category_id, slug, name, display_order)
SELECT category.id, skill.slug, skill.name, skill.display_order
FROM (
  VALUES
    ('academic-learning', 'mathematics', 'Mathematics', 1),
    ('academic-learning', 'physics', 'Physics', 2),
    ('academic-learning', 'chemistry', 'Chemistry', 3),
    ('academic-learning', 'biology', 'Biology', 4),
    ('academic-learning', 'english', 'English', 5),
    ('academic-learning', 'computer-science', 'Computer Science', 6),
    ('academic-learning', 'programming', 'Programming', 7),
    ('academic-learning', 'school-tuition', 'School tuition', 8),
    ('academic-learning', 'college-subjects', 'College subjects', 9),
    ('academic-learning', 'jee-preparation', 'JEE preparation', 10),
    ('academic-learning', 'neet-preparation', 'NEET preparation', 11),
    ('academic-learning', 'gate-preparation', 'GATE preparation', 12),
    ('music-performing-arts', 'guitar', 'Guitar', 1),
    ('music-performing-arts', 'piano', 'Piano', 2),
    ('music-performing-arts', 'singing', 'Singing', 3),
    ('music-performing-arts', 'drums', 'Drums', 4),
    ('music-performing-arts', 'dance', 'Dance', 5),
    ('music-performing-arts', 'acting', 'Acting', 6),
    ('music-performing-arts', 'music-production', 'Music production', 7),
    ('sports-fitness', 'cricket', 'Cricket', 1),
    ('sports-fitness', 'football', 'Football', 2),
    ('sports-fitness', 'badminton', 'Badminton', 3),
    ('sports-fitness', 'table-tennis', 'Table Tennis', 4),
    ('sports-fitness', 'swimming', 'Swimming', 5),
    ('sports-fitness', 'yoga', 'Yoga', 6),
    ('sports-fitness', 'personal-fitness', 'Personal fitness', 7),
    ('sports-fitness', 'martial-arts', 'Martial arts', 8),
    ('lifestyle-hobbies', 'cooking', 'Cooking', 1),
    ('lifestyle-hobbies', 'baking', 'Baking', 2),
    ('lifestyle-hobbies', 'photography', 'Photography', 3),
    ('lifestyle-hobbies', 'painting', 'Painting', 4),
    ('lifestyle-hobbies', 'gardening', 'Gardening', 5),
    ('lifestyle-hobbies', 'drawing', 'Drawing', 6),
    ('lifestyle-hobbies', 'arts-and-crafts', 'Arts and crafts', 7),
    ('languages-communication', 'english-speaking', 'English speaking', 1),
    ('languages-communication', 'hindi', 'Hindi', 2),
    ('languages-communication', 'french', 'French', 3),
    ('languages-communication', 'german', 'German', 4),
    ('languages-communication', 'japanese', 'Japanese', 5),
    ('languages-communication', 'public-speaking', 'Public speaking', 6),
    ('languages-communication', 'communication-skills', 'Communication skills', 7),
    ('professional-digital-skills', 'python', 'Python', 1),
    ('professional-digital-skills', 'web-development', 'Web development', 2),
    ('professional-digital-skills', 'artificial-intelligence', 'Artificial Intelligence', 3),
    ('professional-digital-skills', 'machine-learning', 'Machine Learning', 4),
    ('professional-digital-skills', 'graphic-design', 'Graphic design', 5),
    ('professional-digital-skills', 'video-editing', 'Video editing', 6),
    ('professional-digital-skills', 'excel', 'Excel', 7),
    ('professional-digital-skills', 'digital-marketing', 'Digital marketing', 8),
    ('professional-digital-skills', 'data-analytics', 'Data analytics', 9)
) AS skill(category_slug, slug, name, display_order)
JOIN public.learning_categories AS category
  ON category.slug = skill.category_slug
ON CONFLICT (category_id, slug) DO UPDATE
SET name = EXCLUDED.name,
    display_order = EXCLUDED.display_order,
    updated_at = NOW();

CREATE INDEX IF NOT EXISTS learning_categories_active_order_idx
  ON public.learning_categories (is_active, display_order);
CREATE INDEX IF NOT EXISTS learning_skills_category_active_order_idx
  ON public.learning_skills (category_id, is_active, display_order);

ALTER TABLE public.tutor_profiles
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS pincode TEXT,
  ADD COLUMN IF NOT EXISTS service_areas TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS category_details JSONB NOT NULL DEFAULT '{}'::JSONB;

ALTER TABLE public.student_requests
  ADD COLUMN IF NOT EXISTS learner_user_id UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS contact_preferences TEXT[] NOT NULL
    DEFAULT ARRAY['phone', 'email']::TEXT[];

CREATE INDEX IF NOT EXISTS student_requests_learner_created_idx
  ON public.student_requests (learner_user_id, created_at DESC);

ALTER TABLE public.tutor_reviews
  ADD COLUMN IF NOT EXISTS reviewer_user_id UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS requirement_id UUID
    REFERENCES public.student_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS moderation_status TEXT NOT NULL DEFAULT 'legacy'
    CHECK (moderation_status IN ('legacy', 'pending', 'approved', 'rejected'));

CREATE UNIQUE INDEX IF NOT EXISTS tutor_reviews_requirement_author_unique_idx
  ON public.tutor_reviews (tutor_id, reviewer_user_id, requirement_id)
  WHERE reviewer_user_id IS NOT NULL AND requirement_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.instructor_skills (
  instructor_profile_id UUID NOT NULL
    REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL
    REFERENCES public.learning_skills(id) ON DELETE RESTRICT,
  levels_taught TEXT[] NOT NULL DEFAULT '{}',
  years_experience INTEGER CHECK (years_experience IS NULL OR years_experience >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (instructor_profile_id, skill_id)
);

CREATE TABLE IF NOT EXISTS public.requirement_skills (
  requirement_id UUID NOT NULL
    REFERENCES public.student_requests(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL
    REFERENCES public.learning_skills(id) ON DELETE RESTRICT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (requirement_id, skill_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS requirement_skills_one_primary_idx
  ON public.requirement_skills (requirement_id)
  WHERE is_primary;

INSERT INTO public.instructor_skills (instructor_profile_id, skill_id)
SELECT tutor.id, skill.id
FROM public.tutor_profiles AS tutor
CROSS JOIN LATERAL unnest(tutor.subjects) AS subject(name)
JOIN public.learning_skills AS skill
  ON LOWER(BTRIM(skill.name)) = LOWER(BTRIM(subject.name))
ON CONFLICT (instructor_profile_id, skill_id) DO NOTHING;

INSERT INTO public.requirement_skills (requirement_id, skill_id)
SELECT requirement.id, skill.id
FROM public.student_requests AS requirement
CROSS JOIN LATERAL unnest(requirement.subjects) AS subject(name)
JOIN public.learning_skills AS skill
  ON LOWER(BTRIM(skill.name)) = LOWER(BTRIM(subject.name))
ON CONFLICT (requirement_id, skill_id) DO NOTHING;

CREATE INDEX IF NOT EXISTS instructor_skills_skill_idx
  ON public.instructor_skills (skill_id, instructor_profile_id);
CREATE INDEX IF NOT EXISTS requirement_skills_skill_idx
  ON public.requirement_skills (skill_id, requirement_id);

CREATE TABLE IF NOT EXISTS public.category_lead_pricing (
  category_id UUID PRIMARY KEY
    REFERENCES public.learning_categories(id) ON DELETE CASCADE,
  unlock_cost NUMERIC(10, 1) NOT NULL CHECK (unlock_cost > 0),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.instructor_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_profile_id UUID NOT NULL
    REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  credential_type TEXT NOT NULL
    CHECK (credential_type IN ('qualification', 'certification')),
  name TEXT NOT NULL,
  issuer TEXT,
  issued_on DATE,
  expires_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS instructor_credentials_profile_idx
  ON public.instructor_credentials (instructor_profile_id, created_at);

CREATE TABLE IF NOT EXISTS public.instructor_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_profile_id UUID NOT NULL
    REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  credential_id UUID
    REFERENCES public.instructor_credentials(id) ON DELETE CASCADE,
  verification_type TEXT NOT NULL
    CHECK (verification_type IN ('email', 'phone', 'identity', 'qualification', 'certification')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'verified', 'rejected', 'expired')),
  evidence_path TEXT,
  reviewer_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS instructor_verifications_profile_status_idx
  ON public.instructor_verifications (instructor_profile_id, status);

CREATE TABLE IF NOT EXISTS public.instructor_portfolio_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_profile_id UUID NOT NULL
    REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  storage_path TEXT,
  external_url TEXT,
  caption TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT instructor_portfolio_media_source_check
    CHECK (storage_path IS NOT NULL OR external_url IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS instructor_portfolio_profile_order_idx
  ON public.instructor_portfolio_items (instructor_profile_id, display_order);

CREATE TABLE IF NOT EXISTS public.requirement_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id UUID NOT NULL
    REFERENCES public.student_requests(id) ON DELETE CASCADE,
  instructor_profile_id UUID NOT NULL
    REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT requirement_responses_one_per_instructor
    UNIQUE (requirement_id, instructor_profile_id)
);

CREATE INDEX IF NOT EXISTS requirement_responses_instructor_created_idx
  ON public.requirement_responses (instructor_profile_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.saved_instructors (
  learner_user_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE,
  instructor_profile_id UUID NOT NULL
    REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (learner_user_id, instructor_profile_id)
);

CREATE INDEX IF NOT EXISTS saved_instructors_profile_idx
  ON public.saved_instructors (instructor_profile_id, learner_user_id);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::JSONB
    CHECK (JSONB_TYPEOF(payload) = 'object'),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS notifications_user_unread_created_idx
  ON public.notifications (user_id, created_at DESC)
  WHERE read_at IS NULL;

CREATE TABLE IF NOT EXISTS public.lead_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE,
  requirement_id UUID NOT NULL
    REFERENCES public.student_requests(id) ON DELETE CASCADE,
  reason TEXT NOT NULL
    CHECK (reason IN ('closed', 'inaccurate', 'duplicate', 'spam', 'other')),
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'reviewed', 'dismissed')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT lead_reports_one_per_user_requirement
    UNIQUE (reporter_user_id, requirement_id)
);

CREATE INDEX IF NOT EXISTS lead_reports_status_created_idx
  ON public.lead_reports (status, created_at DESC);

CREATE OR REPLACE FUNCTION public.replace_instructor_skills(
  p_user_id UUID,
  p_skill_ids UUID[]
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_profile_id UUID;
  v_valid_count INTEGER;
BEGIN
  IF p_skill_ids IS NULL THEN
    RAISE EXCEPTION 'Skill IDs are required';
  END IF;

  SELECT id INTO v_profile_id
  FROM public.tutor_profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Instructor profile not found';
  END IF;

  SELECT COUNT(DISTINCT id) INTO v_valid_count
  FROM public.learning_skills
  WHERE id = ANY(p_skill_ids) AND is_active;

  IF v_valid_count <> CARDINALITY(p_skill_ids) THEN
    RAISE EXCEPTION 'One or more selected skills are unavailable';
  END IF;

  DELETE FROM public.instructor_skills
  WHERE instructor_profile_id = v_profile_id;

  INSERT INTO public.instructor_skills (instructor_profile_id, skill_id)
  SELECT v_profile_id, selected.skill_id
  FROM UNNEST(p_skill_ids) AS selected(skill_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.create_student_requirement_with_skills(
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
BEGIN
  IF p_skill_ids IS NULL OR CARDINALITY(p_skill_ids) = 0 THEN
    RAISE EXCEPTION 'At least one catalog skill is required';
  END IF;

  SELECT COUNT(DISTINCT id) INTO v_valid_count
  FROM public.learning_skills
  WHERE id = ANY(p_skill_ids) AND is_active;

  IF v_valid_count <> CARDINALITY(p_skill_ids) THEN
    RAISE EXCEPTION 'One or more selected skills are unavailable';
  END IF;

  INSERT INTO public.student_requests (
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
    p_display_name,
    p_city,
    p_mode,
    p_subjects,
    p_headline,
    p_description,
    p_budget_amount,
    p_budget_frequency,
    p_unlock_cost,
    p_preferred_timings,
    p_level
  )
  RETURNING id INTO v_requirement_id;

  INSERT INTO public.student_private_contacts (request_id, full_name, phone, email)
  VALUES (
    v_requirement_id,
    p_contact_full_name,
    p_contact_phone,
    p_contact_email
  );

  INSERT INTO public.requirement_skills (requirement_id, skill_id, is_primary)
  SELECT v_requirement_id, selected.skill_id, selected.ordinality = 1
  FROM UNNEST(p_skill_ids) WITH ORDINALITY AS selected(skill_id, ordinality);

  RETURN v_requirement_id;
END;
$$;

REVOKE ALL ON FUNCTION public.replace_instructor_skills(UUID, UUID[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_instructor_skills(UUID, UUID[])
  TO service_role;

REVOKE ALL ON FUNCTION public.create_student_requirement_with_skills(
  TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, NUMERIC, TEXT, NUMERIC,
  TEXT, TEXT, TEXT, TEXT, TEXT, UUID[]
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_student_requirement_with_skills(
  TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, NUMERIC, TEXT, NUMERIC,
  TEXT, TEXT, TEXT, TEXT, TEXT, UUID[]
) TO service_role;

DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'learning_categories',
    'learning_skills',
    'instructor_skills',
    'requirement_skills',
    'category_lead_pricing',
    'instructor_credentials',
    'instructor_verifications',
    'instructor_portfolio_items',
    'requirement_responses',
    'saved_instructors',
    'notifications',
    'lead_reports'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', table_name);
    EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role', table_name);
  END LOOP;
END;
$$;
