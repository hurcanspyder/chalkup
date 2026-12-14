-- Chalkup Seed Data: Demo Tutor (150.0 Credits), 6 Tutor Profiles, 8 Student Requirements

-- Demo Tutor Account (150.0 Credits) + 5 Additional Tutors
INSERT INTO public.profiles (id, full_name, email, role, credits_balance) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Rohan Deshmukh', 'rohan.deshmukh@chalkup.in', 'tutor', 150.0),
  ('11111111-1111-4111-8111-111111111102', 'Dr. Kavita Iyer', 'kavita.iyer@chalkup.in', 'tutor', 240.0),
  ('11111111-1111-4111-8111-111111111103', 'Priya Nair', 'priya.nair@chalkup.in', 'tutor', 90.0),
  ('11111111-1111-4111-8111-111111111104', 'Arjun Malhotra', 'arjun.malhotra@chalkup.in', 'tutor', 180.0),
  ('11111111-1111-4111-8111-111111111105', 'Sneha Kulkarni', 'sneha.kulkarni@chalkup.in', 'tutor', 60.0),
  ('11111111-1111-4111-8111-111111111106', 'Vikramaditya Rao', 'vikram.rao@chalkup.in', 'tutor', 300.0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.tutor_profiles (
  id, user_id, slug, full_name, headline, bio, education, subjects,
  hourly_fee, teaching_mode, city, availability, years_experience,
  rating, reviews_count, verified, languages
) VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'rohan-deshmukh',
    'Rohan Deshmukh',
    'Senior Software Engineer & DSA / Python Mentor',
    '6+ years mentoring B.Tech students and working professionals in Data Structures, Algorithms, C++, and Python. My sessions focus on problem-solving patterns, live whiteboarding, and clean code habits rather than rote memorization.',
    'B.Tech Computer Science, NIT Surathkal',
    ARRAY['Python', 'DSA', 'C++', 'System Design'],
    700.0,
    'Both',
    'Bengaluru',
    'Weekdays 7 PM – 10 PM IST & Weekends',
    6,
    4.92,
    28,
    true,
    ARRAY['English', 'Hindi', 'Marathi']
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111102',
    'dr-kavita-iyer',
    'Dr. Kavita Iyer',
    'PhD Physics Educator — Class 11/12 CBSE & JEE Specialist',
    'Former university physics lecturer with 11 years of teaching experience. I break down mechanics, electromagnetism, and modern physics using first-principles derivations and structured numerical drills.',
    'Ph.D. Physics, IISc Bengaluru',
    ARRAY['Class 12 Physics', 'Class 11 Physics', 'JEE Physics', 'Calculus'],
    850.0,
    'Both',
    'Chennai',
    'Mon–Sat 4 PM – 8 PM IST',
    11,
    4.98,
    46,
    true,
    ARRAY['English', 'Tamil']
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111103',
    'priya-nair',
    'Priya Nair',
    'Applied Mathematics & Calculus Tutor (IIT Madras)',
    'Specializing in Calculus, Linear Algebra, and Class 10–12 CBSE/ICSE Mathematics. Every student gets customized weekly problem sheets and step-by-step error logs.',
    'M.Sc. Mathematics, IIT Madras',
    ARRAY['Calculus', 'Class 12 Maths', 'Class 10 Maths', 'Linear Algebra'],
    650.0,
    'Online',
    'Online',
    'Flexible Mornings & Evenings',
    5,
    4.88,
    19,
    true,
    ARRAY['English', 'Malayalam', 'Hindi']
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111104',
    'arjun-malhotra',
    'Arjun Malhotra',
    'IELTS 8.5 Band & Executive Spoken English Coach',
    'Trained over 200 students and early-career professionals in fluency, pronunciation clarity, IELTS Academic/General modules, and structured interview storytelling.',
    'M.A. English Literature, Delhi University • CELTA Certified',
    ARRAY['Spoken English', 'IELTS', 'Business Communication', 'Interview Prep'],
    450.0,
    'Both',
    'Mumbai',
    'Daily 8 AM – 11 AM & 6 PM – 9 PM IST',
    7,
    4.90,
    34,
    true,
    ARRAY['English', 'Hindi', 'Punjabi']
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    '11111111-1111-4111-8111-111111111105',
    'sneha-kulkarni',
    'Sneha Kulkarni',
    'Full-Stack Python, Django & SQL Project Mentor',
    'Hands-on software mentor helping college students and career switchers build production-ready web apps, APIs, and database schemas from scratch.',
    'M.Tech Information Technology, COEP Pune',
    ARRAY['Python', 'Django', 'SQL', 'JavaScript'],
    600.0,
    'Both',
    'Pune',
    'Tue–Sun 6 PM – 9:30 PM IST',
    4,
    4.84,
    15,
    true,
    ARRAY['English', 'Marathi', 'Hindi']
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    '11111111-1111-4111-8111-111111111106',
    'vikramaditya-rao',
    'Vikramaditya Rao',
    'Organic Chemistry & JEE/NEET Rank Booster',
    '9 years coaching serious JEE & NEET aspirants. Reaction mechanisms made visual and intuitive without memorizing hundreds of disconnected exceptions.',
    'M.Sc. Chemistry, University of Hyderabad',
    ARRAY['Organic Chemistry', 'Physical Chemistry', 'JEE Advanced', 'NEET Chemistry'],
    750.0,
    'Both',
    'Hyderabad',
    'Weekdays 5 PM – 9 PM & Sunday Full Day',
    9,
    4.94,
    31,
    true,
    ARRAY['English', 'Telugu', 'Hindi']
  )
ON CONFLICT (id) DO NOTHING;

-- 8 Student Requirements across varied budgets (30 / 60 / 120 credit tiers)
INSERT INTO public.student_requests (
  id, student_display_name, city, mode, subjects, headline, description,
  budget_amount, budget_frequency, unlock_cost, preferred_timings, level, created_at
) VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    'Aarav S.', 'Bengaluru', 'In-Person',
    ARRAY['DSA', 'C++', 'Python'],
    'Need help with Data Structures & C++ for semester exams',
    'Second-year CSE student in Indiranagar looking for 1-on-1 coaching in Trees, Graphs, Dynamic Programming, and C++ STL before end-semester exams in 6 weeks.',
    600.0, 'Per Hour', 60.0, 'Weekdays after 6:30 PM or Saturday mornings', 'Undergraduate', NOW() - INTERVAL '2 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'Ananya M.', 'Online', 'Online',
    ARRAY['Class 12 Physics', 'Calculus'],
    'Class 12 CBSE Physics & Calculus board exam preparation',
    'Looking for an experienced educator to cover Electrostatics, Optics, and Integration with weekly mock tests and previous 10-year CBSE paper reviews.',
    500.0, 'Per Hour', 60.0, 'Mon/Wed/Fri 5 PM – 6:30 PM IST', 'Class 12', NOW() - INTERVAL '3 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'Kabir R.', 'Mumbai', 'In-Person',
    ARRAY['Spoken English', 'Interview Prep'],
    'Spoken English & business communication coaching for interviews',
    'Final-year B.Com graduate in Bandra preparing for analyst interviews. Need structured speaking practice, confidence building, and mock HR Q&A.',
    250.0, 'Per Hour', 30.0, 'Morning 9 AM – 10 AM, 3 days a week', 'Beginner / Professional', NOW() - INTERVAL '5 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    'Diya K.', 'Online', 'Online',
    ARRAY['Python', 'Django', 'SQL'],
    'Full-stack Python & Django backend project mentorship',
    'Building a REST API and PostgreSQL inventory platform for my final-year capstone. Need weekly code reviews, architecture guidance, and debugging support.',
    8500.0, 'Per Month', 120.0, 'Weekend afternoons + 2 weekday check-ins', 'Undergraduate / Project', NOW() - INTERVAL '6 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    'Vihaan T.', 'Delhi NCR', 'Hybrid',
    ARRAY['Organic Chemistry', 'JEE Advanced'],
    'JEE Main & Advanced Organic Chemistry intensive coaching',
    'Dropper batch student in South Delhi aiming for <2000 AIR. Need rigorous mechanism drills, stereochemistry clarity, and doubt-clearing sessions.',
    9000.0, 'Per Month', 120.0, 'Daily evening slots 7 PM – 8:30 PM', 'Competitive Exam', NOW() - INTERVAL '9 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    'Meera N.', 'Pune', 'In-Person',
    ARRAY['Class 10 Maths'],
    'Class 10 ICSE Mathematics foundational revision',
    'Need a patient home tutor near Kothrud for my daughter covering Trigonometry, Mensuration, and Banking twice a week.',
    280.0, 'Per Hour', 30.0, 'Tue & Thu 4:30 PM – 6 PM', 'Class 10', NOW() - INTERVAL '1 day'
  ),
  (
    '33333333-3333-4333-8333-333333333307',
    'Siddharth P.', 'Online', 'Online',
    ARRAY['DSA', 'System Design'],
    'System Design & LeetCode DSA prep for senior SDE interviews',
    '4 years experience Java engineer targeting product companies in 8 weeks. Want mock coding rounds and HLD/LLD architecture critiques.',
    12000.0, 'Fixed Project', 120.0, 'Late evenings 9 PM+ or Sunday mornings', 'Working Professional', NOW() - INTERVAL '1 day'
  ),
  (
    '33333333-3333-4333-8333-333333333308',
    'Ishita G.', 'Hyderabad', 'Online',
    ARRAY['IELTS', 'Spoken English'],
    'IELTS Academic Writing & Speaking 7.5+ band target',
    'Applying for Fall MS admissions. Currently scoring 6.5 in Writing Task 2; need essay feedback and timed speaking drills over 4 weeks.',
    450.0, 'Per Hour', 60.0, 'Weekdays 7 AM – 8:30 AM IST', 'Exam Prep', NOW() - INTERVAL '2 days'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_private_contacts (request_id, full_name, phone, email) VALUES
  ('33333333-3333-4333-8333-333333333301', 'Aarav Sharma', '+91 98452 71042', 'aarav.sharma98@gmail.com'),
  ('33333333-3333-4333-8333-333333333302', 'Ananya Menon', '+91 97401 38219', 'ananya.menon@outlook.com'),
  ('33333333-3333-4333-8333-333333333303', 'Kabir Rathore', '+91 98204 55913', 'kabir.rathore@gmail.com'),
  ('33333333-3333-4333-8333-333333333304', 'Diya Krishnamurthy', '+91 96118 44027', 'diya.k.dev@gmail.com'),
  ('33333333-3333-4333-8333-333333333305', 'Vihaan Taneja', '+91 98103 62845', 'vihaan.taneja@yahoo.co.in'),
  ('33333333-3333-4333-8333-333333333306', 'Meera Nadkarni', '+91 97654 19830', 'sunita.nadkarni@gmail.com'),
  ('33333333-3333-4333-8333-333333333307', 'Siddharth Pillai', '+91 99001 87321', 'siddharth.pillai@proton.me'),
  ('33333333-3333-4333-8333-333333333308', 'Ishita Gupta', '+91 98851 20469', 'ishita.gupta07@gmail.com')
ON CONFLICT (request_id) DO NOTHING;

-- Initial seed credit transaction for Demo Tutor (150.0 Credits)
INSERT INTO public.credit_transactions (
  id, user_id, type, amount_credits, amount_inr, pack_name, description, status
) VALUES (
  '44444444-4444-4444-8444-444444444401',
  '11111111-1111-4111-8111-111111111101',
  'bonus',
  150.0,
  0.0,
  'Welcome Demo Wallet',
  'Demo tutor account seeded with 150.0 starter credits',
  'completed'
) ON CONFLICT (id) DO NOTHING;
