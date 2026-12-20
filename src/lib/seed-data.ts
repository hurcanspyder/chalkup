import type {
  CreditTransaction,
  ContactPreference,
  MarketplaceNotification,
  RequirementResponseSummary,
  StudentPrivateContact,
  StudentRequestPublic,
  TutorInquiry,
  TutorProfile,
  TutorReview,
  UnlockedContactRecord,
  UserProfile,
} from "./types";

export const DEMO_TUTOR_USER_ID = "11111111-1111-4111-8111-111111111101";

export interface LocalStudentRequest extends Omit<
  StudentRequestPublic,
  "is_unlocked" | "masked_phone" | "masked_email" | "unlocked_contact"
> {
  learner_user_id?: string | null;
  contact_preferences?: ContactPreference[];
}

export type LocalRequirementResponse = Omit<
  RequirementResponseSummary,
  "instructor_name" | "instructor_slug" | "instructor_avatar_url"
>;

export interface LocalSavedInstructor {
  learner_user_id: string;
  instructor_profile_id: string;
  created_at: string;
}

export interface LocalNotification extends MarketplaceNotification {
  user_id: string;
}

export interface LocalLeadReport {
  id: string;
  reporter_user_id: string;
  requirement_id: string;
  reason: "closed" | "inaccurate" | "duplicate" | "spam" | "other";
  details: string | null;
  status: "pending" | "reviewed" | "dismissed";
  created_at: string;
}

export interface LocalDatabaseState {
  profiles: UserProfile[];
  tutor_profiles: TutorProfile[];
  profile_creation_promotion_started_at: string;
  tutor_reviews: TutorReview[];
  student_requests: LocalStudentRequest[];
  student_private_contacts: StudentPrivateContact[];
  unlocked_contacts: UnlockedContactRecord[];
  credit_transactions: CreditTransaction[];
  tutor_inquiries: TutorInquiry[];
  requirement_responses: LocalRequirementResponse[];
  saved_instructors: LocalSavedInstructor[];
  notifications: LocalNotification[];
  lead_reports: LocalLeadReport[];
  profile_views: Array<{ instructor_profile_id: string; viewed_at: string }>;
  featured_instructors: Array<{ instructor_profile_id: string; display_order: number }>;
}

export function createSeedData(): LocalDatabaseState {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const daysAgo = (d: number) => new Date(now - d * 86400 * 1000).toISOString();

  const profiles: UserProfile[] = [
    {
      id: DEMO_TUTOR_USER_ID,
      full_name: "Rohan Deshmukh",
      email: "rohan.deshmukh@chalkup.in",
      role: "tutor",
      credits_balance: 150.0,
      avatar_url: null,
      created_at: daysAgo(45),
    },
    {
      id: "11111111-1111-4111-8111-111111111102",
      full_name: "Dr. Kavita Iyer",
      email: "kavita.iyer@chalkup.in",
      role: "tutor",
      credits_balance: 240.0,
      avatar_url: null,
      created_at: daysAgo(90),
    },
    {
      id: "11111111-1111-4111-8111-111111111103",
      full_name: "Priya Nair",
      email: "priya.nair@chalkup.in",
      role: "tutor",
      credits_balance: 90.0,
      avatar_url: null,
      created_at: daysAgo(60),
    },
    {
      id: "11111111-1111-4111-8111-111111111104",
      full_name: "Arjun Malhotra",
      email: "arjun.malhotra@chalkup.in",
      role: "tutor",
      credits_balance: 180.0,
      avatar_url: null,
      created_at: daysAgo(75),
    },
    {
      id: "11111111-1111-4111-8111-111111111105",
      full_name: "Sneha Kulkarni",
      email: "sneha.kulkarni@chalkup.in",
      role: "tutor",
      credits_balance: 60.0,
      avatar_url: null,
      created_at: daysAgo(30),
    },
    {
      id: "11111111-1111-4111-8111-111111111106",
      full_name: "Vikramaditya Rao",
      email: "vikram.rao@chalkup.in",
      role: "tutor",
      credits_balance: 300.0,
      avatar_url: null,
      created_at: daysAgo(120),
    },
  ];

  const tutor_profiles: TutorProfile[] = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      user_id: DEMO_TUTOR_USER_ID,
      slug: "rohan-deshmukh",
      full_name: "Rohan Deshmukh",
      headline: "Senior Software Engineer & DSA / Python Mentor",
      bio: "6+ years mentoring B.Tech students and working professionals in Data Structures, Algorithms, C++, and Python. My sessions focus on problem-solving patterns, live whiteboarding, and clean code habits rather than rote memorization.",
      education: "B.Tech Computer Science, NIT Surathkal",
      subjects: ["Python", "DSA", "C++", "System Design"],
      hourly_fee: 700,
      teaching_mode: "Both",
      city: "Bengaluru",
      availability: "Weekdays 7 PM – 10 PM IST & Weekends",
      years_experience: 6,
      rating: 4.92,
      reviews_count: 3,
      verified: true,
      avatar_url: null,
      languages: ["English", "Hindi", "Marathi"],
      created_at: daysAgo(45),
      updated_at: daysAgo(2),
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      user_id: "11111111-1111-4111-8111-111111111102",
      slug: "dr-kavita-iyer",
      full_name: "Dr. Kavita Iyer",
      headline: "PhD Physics Educator — Class 11/12 CBSE & JEE Specialist",
      bio: "Former university physics lecturer with 11 years of teaching experience. I break down mechanics, electromagnetism, and modern physics using first-principles derivations and structured numerical drills.",
      education: "Ph.D. Physics, IISc Bengaluru",
      subjects: ["Class 12 Physics", "Class 11 Physics", "JEE Physics", "Calculus"],
      hourly_fee: 850,
      teaching_mode: "Both",
      city: "Chennai",
      availability: "Mon–Sat 4 PM – 8 PM IST",
      years_experience: 11,
      rating: 4.98,
      reviews_count: 2,
      verified: true,
      avatar_url: null,
      languages: ["English", "Tamil"],
      created_at: daysAgo(90),
      updated_at: daysAgo(5),
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      user_id: "11111111-1111-4111-8111-111111111103",
      slug: "priya-nair",
      full_name: "Priya Nair",
      headline: "Applied Mathematics & Calculus Tutor (IIT Madras)",
      bio: "Specializing in Calculus, Linear Algebra, and Class 10–12 CBSE/ICSE Mathematics. Every student gets customized weekly problem sheets and step-by-step error logs.",
      education: "M.Sc. Mathematics, IIT Madras",
      subjects: ["Calculus", "Class 12 Maths", "Class 10 Maths", "Linear Algebra"],
      hourly_fee: 650,
      teaching_mode: "Online",
      city: "Online",
      availability: "Flexible Mornings & Evenings",
      years_experience: 5,
      rating: 4.88,
      reviews_count: 2,
      verified: true,
      avatar_url: null,
      languages: ["English", "Malayalam", "Hindi"],
      created_at: daysAgo(60),
      updated_at: daysAgo(4),
    },
    {
      id: "22222222-2222-4222-8222-222222222204",
      user_id: "11111111-1111-4111-8111-111111111104",
      slug: "arjun-malhotra",
      full_name: "Arjun Malhotra",
      headline: "IELTS 8.5 Band & Executive Spoken English Coach",
      bio: "Trained over 200 students and early-career professionals in fluency, pronunciation clarity, IELTS Academic/General modules, and structured interview storytelling.",
      education: "M.A. English Literature, Delhi University • CELTA Certified",
      subjects: ["Spoken English", "IELTS", "Business Communication", "Interview Prep"],
      hourly_fee: 450,
      teaching_mode: "Both",
      city: "Mumbai",
      availability: "Daily 8 AM – 11 AM & 6 PM – 9 PM IST",
      years_experience: 7,
      rating: 4.9,
      reviews_count: 2,
      verified: true,
      avatar_url: null,
      languages: ["English", "Hindi", "Punjabi"],
      created_at: daysAgo(75),
      updated_at: daysAgo(3),
    },
    {
      id: "22222222-2222-4222-8222-222222222205",
      user_id: "11111111-1111-4111-8111-111111111105",
      slug: "sneha-kulkarni",
      full_name: "Sneha Kulkarni",
      headline: "Full-Stack Python, Django & SQL Project Mentor",
      bio: "Hands-on software mentor helping college students and career switchers build production-ready web apps, APIs, and database schemas from scratch.",
      education: "M.Tech Information Technology, COEP Pune",
      subjects: ["Python", "Django", "SQL", "JavaScript"],
      hourly_fee: 600,
      teaching_mode: "Both",
      city: "Pune",
      availability: "Tue–Sun 6 PM – 9:30 PM IST",
      years_experience: 4,
      rating: 4.84,
      reviews_count: 2,
      verified: true,
      avatar_url: null,
      languages: ["English", "Marathi", "Hindi"],
      created_at: daysAgo(30),
      updated_at: daysAgo(1),
    },
    {
      id: "22222222-2222-4222-8222-222222222206",
      user_id: "11111111-1111-4111-8111-111111111106",
      slug: "vikramaditya-rao",
      full_name: "Vikramaditya Rao",
      headline: "Organic Chemistry & JEE/NEET Rank Booster",
      bio: "9 years coaching serious JEE & NEET aspirants. Reaction mechanisms made visual and intuitive without memorizing hundreds of disconnected exceptions.",
      education: "M.Sc. Chemistry, University of Hyderabad",
      subjects: ["Organic Chemistry", "Physical Chemistry", "JEE Advanced", "NEET Chemistry"],
      hourly_fee: 750,
      teaching_mode: "Both",
      city: "Hyderabad",
      availability: "Weekdays 5 PM – 9 PM & Sunday Full Day",
      years_experience: 9,
      rating: 4.94,
      reviews_count: 2,
      verified: true,
      avatar_url: null,
      languages: ["English", "Telugu", "Hindi"],
      created_at: daysAgo(120),
      updated_at: daysAgo(6),
    },
  ];

  const tutor_reviews: TutorReview[] = [
    {
      id: "rev-1",
      tutor_id: "22222222-2222-4222-8222-222222222201",
      reviewer_name: "Karthik V.",
      reviewer_context: "DSA & C++ • Bengaluru",
      rating: 5,
      comment: "Rohan helped me go from struggling with recursion to solving graph and DP problems cleanly before campus placements.",
      created_at: daysAgo(12),
    },
    {
      id: "rev-2",
      tutor_id: "22222222-2222-4222-8222-222222222201",
      reviewer_name: "Neha B.",
      reviewer_context: "Python Automation • Online",
      rating: 5,
      comment: "Patient, structured, and always shares clean notes after every session. Worth every rupee.",
      created_at: daysAgo(24),
    },
    {
      id: "rev-3",
      tutor_id: "22222222-2222-4222-8222-222222222201",
      reviewer_name: "Pranav S.",
      reviewer_context: "System Design • Bengaluru",
      rating: 5,
      comment: "Mock interviews felt identical to actual product-company rounds. Practical feedback throughout.",
      created_at: daysAgo(35),
    },
    {
      id: "rev-4",
      tutor_id: "22222222-2222-4222-8222-222222222202",
      reviewer_name: "Shruti R.",
      reviewer_context: "Class 12 CBSE Physics • Chennai",
      rating: 5,
      comment: "Scored 97/100 in Class 12 Physics boards. Dr. Iyer's conceptual clarity on Gauss's Law and Optics is unmatched.",
      created_at: daysAgo(14),
    },
    {
      id: "rev-5",
      tutor_id: "22222222-2222-4222-8222-222222222202",
      reviewer_name: "Aditya K.",
      reviewer_context: "JEE Physics • Online",
      rating: 5,
      comment: "Finally understood rotational mechanics from first principles instead of formula cramming.",
      created_at: daysAgo(40),
    },
    {
      id: "rev-6",
      tutor_id: "22222222-2222-4222-8222-222222222203",
      reviewer_name: "Riya M.",
      reviewer_context: "Calculus • Online",
      rating: 5,
      comment: "Priya's weekly error-log method boosted my Calculus accuracy dramatically.",
      created_at: daysAgo(10),
    },
    {
      id: "rev-7",
      tutor_id: "22222222-2222-4222-8222-222222222203",
      reviewer_name: "Devansh P.",
      reviewer_context: "Class 12 Maths • Online",
      rating: 5,
      comment: "Always punctual and adapts pace depending on what topics feel tough.",
      created_at: daysAgo(29),
    },
    {
      id: "rev-8",
      tutor_id: "22222222-2222-4222-8222-222222222204",
      reviewer_name: "Tanvi S.",
      reviewer_context: "IELTS Academic • Mumbai",
      rating: 5,
      comment: "Moved from 6.5 to 8.0 overall band in 5 weeks with Arjun's writing critiques.",
      created_at: daysAgo(8),
    },
    {
      id: "rev-9",
      tutor_id: "22222222-2222-4222-8222-222222222204",
      reviewer_name: "Saurabh J.",
      reviewer_context: "Business Communication • Online",
      rating: 5,
      comment: "Great feedback on pacing, filler words, and crisp stakeholder updates.",
      created_at: daysAgo(22),
    },
    {
      id: "rev-10",
      tutor_id: "22222222-2222-4222-8222-222222222205",
      reviewer_name: "Omkar D.",
      reviewer_context: "Python & Django • Pune",
      rating: 5,
      comment: "Helped me finish and deploy my capstone backend with clean PostgreSQL queries.",
      created_at: daysAgo(9),
    },
    {
      id: "rev-11",
      tutor_id: "22222222-2222-4222-8222-222222222205",
      reviewer_name: "Anjali W.",
      reviewer_context: "SQL & Python • Online",
      rating: 5,
      comment: "Very practical debugging walkthroughs rather than dry slides.",
      created_at: daysAgo(18),
    },
    {
      id: "rev-12",
      tutor_id: "22222222-2222-4222-8222-222222222206",
      reviewer_name: "Harshita L.",
      reviewer_context: "Organic Chemistry • Hyderabad",
      rating: 5,
      comment: "Reaction mechanisms clicked within three classes. Highly recommended for JEE.",
      created_at: daysAgo(15),
    },
    {
      id: "rev-13",
      tutor_id: "22222222-2222-4222-8222-222222222206",
      reviewer_name: "Nikhil G.",
      reviewer_context: "NEET Chemistry • Online",
      rating: 5,
      comment: "Super clear NCERT line-by-line coverage with targeted mock tests.",
      created_at: daysAgo(32),
    },
  ];

  const student_requests: LocalDatabaseState["student_requests"] = [
    {
      id: "33333333-3333-4333-8333-333333333301",
      student_display_name: "Aarav S.",
      city: "Bengaluru",
      mode: "In-Person",
      subjects: ["DSA", "C++", "Python"],
      headline: "Need help with Data Structures & C++ for semester exams",
      description:
        "Second-year CSE student in Indiranagar looking for 1-on-1 coaching in Trees, Graphs, Dynamic Programming, and C++ STL before end-semester exams in 6 weeks.",
      budget_amount: 600,
      budget_frequency: "Per Hour",
      unlock_cost: 60,
      preferred_timings: "Weekdays after 6:30 PM or Saturday mornings",
      level: "Undergraduate",
      status: "open",
      created_at: hoursAgo(2),
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      student_display_name: "Ananya M.",
      city: "Online",
      mode: "Online",
      subjects: ["Class 12 Physics", "Calculus"],
      headline: "Class 12 CBSE Physics & Calculus board exam preparation",
      description:
        "Looking for an experienced educator to cover Electrostatics, Optics, and Integration with weekly mock tests and previous 10-year CBSE paper reviews.",
      budget_amount: 500,
      budget_frequency: "Per Hour",
      unlock_cost: 60,
      preferred_timings: "Mon / Wed / Fri 5:00 PM – 6:30 PM IST",
      level: "Class 12 CBSE",
      status: "open",
      created_at: hoursAgo(3),
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      student_display_name: "Kabir R.",
      city: "Mumbai",
      mode: "In-Person",
      subjects: ["Spoken English", "Interview Prep"],
      headline: "Spoken English & business communication coaching for interviews",
      description:
        "Final-year B.Com graduate in Bandra preparing for analyst interviews. Need structured speaking practice, confidence building, and mock HR Q&A.",
      budget_amount: 250,
      budget_frequency: "Per Hour",
      unlock_cost: 30,
      preferred_timings: "Mornings 9:00 AM – 10:00 AM, 3 days/week",
      level: "Beginner / Career Prep",
      status: "open",
      created_at: hoursAgo(5),
    },
    {
      id: "33333333-3333-4333-8333-333333333304",
      student_display_name: "Diya K.",
      city: "Online",
      mode: "Online",
      subjects: ["Python", "Django", "SQL"],
      headline: "Full-stack Python & Django backend project mentorship",
      description:
        "Building a REST API and PostgreSQL inventory platform for my final-year capstone. Need weekly code reviews, architecture guidance, and debugging support.",
      budget_amount: 8500,
      budget_frequency: "Per Month",
      unlock_cost: 120,
      preferred_timings: "Weekend afternoons + 2 weekday evening check-ins",
      level: "Undergraduate Project",
      status: "open",
      created_at: hoursAgo(6),
    },
    {
      id: "33333333-3333-4333-8333-333333333305",
      student_display_name: "Vihaan T.",
      city: "Delhi NCR",
      mode: "Hybrid",
      subjects: ["Organic Chemistry", "JEE Advanced"],
      headline: "JEE Main & Advanced Organic Chemistry intensive coaching",
      description:
        "Dropper batch student in South Delhi aiming for <2000 AIR. Need rigorous mechanism drills, stereochemistry clarity, and doubt-clearing sessions.",
      budget_amount: 9000,
      budget_frequency: "Per Month",
      unlock_cost: 120,
      preferred_timings: "Daily evening slots 7:00 PM – 8:30 PM",
      level: "Competitive Exam",
      status: "open",
      created_at: hoursAgo(9),
    },
    {
      id: "33333333-3333-4333-8333-333333333306",
      student_display_name: "Meera N.",
      city: "Pune",
      mode: "In-Person",
      subjects: ["Class 10 Maths"],
      headline: "Class 10 ICSE Mathematics foundational revision",
      description:
        "Need a patient home tutor near Kothrud for my daughter covering Trigonometry, Mensuration, and Banking twice a week before pre-boards.",
      budget_amount: 280,
      budget_frequency: "Per Hour",
      unlock_cost: 30,
      preferred_timings: "Tue & Thu 4:30 PM – 6:00 PM",
      level: "Class 10 ICSE",
      status: "open",
      created_at: daysAgo(1),
    },
    {
      id: "33333333-3333-4333-8333-333333333307",
      student_display_name: "Siddharth P.",
      city: "Online",
      mode: "Online",
      subjects: ["DSA", "System Design"],
      headline: "System Design & LeetCode DSA prep for senior SDE interviews",
      description:
        "4 years experience Java engineer targeting product companies in 8 weeks. Want mock coding rounds and HLD/LLD architecture critiques.",
      budget_amount: 12000,
      budget_frequency: "Fixed Project",
      unlock_cost: 120,
      preferred_timings: "Late evenings 9:00 PM+ or Sunday mornings",
      level: "Working Professional",
      status: "open",
      created_at: daysAgo(1),
    },
    {
      id: "33333333-3333-4333-8333-333333333308",
      student_display_name: "Ishita G.",
      city: "Hyderabad",
      mode: "Online",
      subjects: ["IELTS", "Spoken English"],
      headline: "IELTS Academic Writing & Speaking 7.5+ band target",
      description:
        "Applying for Fall MS admissions. Currently scoring 6.5 in Writing Task 2; need essay feedback and timed speaking drills over 4 weeks.",
      budget_amount: 450,
      budget_frequency: "Per Hour",
      unlock_cost: 60,
      preferred_timings: "Weekdays 7:00 AM – 8:30 AM IST",
      level: "Exam Prep",
      status: "open",
      created_at: daysAgo(2),
    },
  ];

  const student_private_contacts: StudentPrivateContact[] = [
    {
      request_id: "33333333-3333-4333-8333-333333333301",
      full_name: "Aarav Sharma",
      phone: "+91 98452 71042",
      email: "aarav.sharma98@gmail.com",
    },
    {
      request_id: "33333333-3333-4333-8333-333333333302",
      full_name: "Ananya Menon",
      phone: "+91 97401 38219",
      email: "ananya.menon@outlook.com",
    },
    {
      request_id: "33333333-3333-4333-8333-333333333303",
      full_name: "Kabir Rathore",
      phone: "+91 98204 55913",
      email: "kabir.rathore@gmail.com",
    },
    {
      request_id: "33333333-3333-4333-8333-333333333304",
      full_name: "Diya Krishnamurthy",
      phone: "+91 96118 44027",
      email: "diya.k.dev@gmail.com",
    },
    {
      request_id: "33333333-3333-4333-8333-333333333305",
      full_name: "Vihaan Taneja",
      phone: "+91 98103 62845",
      email: "vihaan.taneja@yahoo.co.in",
    },
    {
      request_id: "33333333-3333-4333-8333-333333333306",
      full_name: "Meera Nadkarni",
      phone: "+91 97654 19830",
      email: "sunita.nadkarni@gmail.com",
    },
    {
      request_id: "33333333-3333-4333-8333-333333333307",
      full_name: "Siddharth Pillai",
      phone: "+91 99001 87321",
      email: "siddharth.pillai@proton.me",
    },
    {
      request_id: "33333333-3333-4333-8333-333333333308",
      full_name: "Ishita Gupta",
      phone: "+91 98851 20469",
      email: "ishita.gupta07@gmail.com",
    },
  ];

  const credit_transactions: CreditTransaction[] = [
    {
      id: "44444444-4444-4444-8444-444444444401",
      user_id: DEMO_TUTOR_USER_ID,
      type: "bonus",
      amount_credits: 150.0,
      amount_inr: 0.0,
      pack_name: "Demo Tutor Wallet",
      description: "Pre-loaded demo tutor balance (150 Credits) for testing",
      razorpay_order_id: null,
      razorpay_payment_id: null,
      status: "completed",
      created_at: daysAgo(10),
    },
  ];

  return {
    profile_creation_promotion_started_at: new Date(now).toISOString(),
    profiles,
    tutor_profiles,
    tutor_reviews,
    student_requests,
    student_private_contacts,
    unlocked_contacts: [],
    credit_transactions,
    tutor_inquiries: [],
    requirement_responses: [],
    saved_instructors: [],
    notifications: [],
    lead_reports: [],
    profile_views: [],
    featured_instructors: [],
  };
}
