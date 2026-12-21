import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  MapPin,
  Monitor,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { formatInstructorRate } from "@/lib/pricing";
import type { LearningCatalog, PublicTutorProfile, StudentRequestPage } from "@/lib/types";
import { getSubjectLandingHref } from "@/lib/subject-landings";
import { CITY_LANDINGS } from "@/lib/city-landings";
import { StudentJobBoard } from "./StudentJobBoard";
import { Avatar } from "./Avatar";

const FEATURED_SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Computer Science",
  "Python",
  "Java",
  "C++",
  "Music",
  "Guitar",
  "Competitive Exams",
];

const FAQS = [
  {
    question: "What is ChalkUp?",
    answer:
      "ChalkUp is a learning marketplace where students can explore teacher and tutor profiles, compare subjects and teaching formats, and share learning requirements. Teachers can list their skills and connect with prospective students.",
  },
  {
    question: "How can I find a teacher near me?",
    answer:
      "Open the teacher directory, enter your city in the location filter, and choose In-Person to focus on local teaching options. Check each profile for its service area and contact the teacher to confirm availability.",
  },
  {
    question: "Can I find online tutors in India?",
    answer:
      "Yes. Browse the teacher directory and select Online to view profiles that offer online teaching. Availability and subjects depend on the profiles currently listed.",
  },
  {
    question: "Can I find a Maths tutor for Class 10?",
    answer:
      "Search for Mathematics in the teacher directory, then review each profile’s listed subjects, experience, and teaching format. Confirm the Class 10 syllabus, board, schedule, and availability with the teacher before arranging lessons.",
  },
  {
    question: "How can teachers register on ChalkUp?",
    answer:
      "Choose Become a Teacher to create an account as an instructor. After registration, complete your teacher profile with your subjects, experience, teaching format, location, and fees.",
  },
  {
    question: "Can teachers find students on ChalkUp?",
    answer:
      "Teachers can publish an instructor profile, browse open learning requirements, and use ChalkUp’s response and lead features to connect with prospective students.",
  },
];

function tutorSearchHref(subject: string): string {
  return `/tutors?subject=${encodeURIComponent(subject)}`;
}

function subjectHref(subject: string): string {
  return getSubjectLandingHref(subject) ?? tutorSearchHref(subject);
}

export function FeaturedInstructorsList({
  instructors,
}: {
  instructors: PublicTutorProfile[];
}) {
  if (instructors.length === 0) {
    return (
      <p className="mt-4 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-[#64748B]">
        Instructor profiles will appear here as educators join ChalkUp.
      </p>
    );
  }

  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {instructors.map((instructor) => (
        <Link
          key={instructor.id}
          href={`/tutors/${instructor.slug}`}
          className="rounded-xl border border-[#E5E7EB] bg-white p-4 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <Avatar name={instructor.full_name} src={instructor.avatar_url} size="md" />
            <div className="min-w-0">
              <p className="truncate font-bold">{instructor.full_name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-[#64748B]">
                <MapPin className="h-3 w-3" />
                {instructor.city}
              </p>
            </div>
            {instructor.reviews_count > 0 && (
              <span className="ml-auto text-xs font-bold text-[#0C6506]">
                {instructor.rating.toFixed(1)} ★
              </span>
            )}
          </div>
          <p className="mt-3 line-clamp-2 text-sm font-semibold">{instructor.headline}</p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="line-clamp-1 text-xs text-[#64748B]">
              {instructor.subjects.slice(0, 3).join(" · ")}
            </span>
            <span className="shrink-0 text-sm font-bold text-[#0C6506]">
              {formatInstructorRate(
                instructor.hourly_fee,
                instructor.pricing_unit,
                instructor.session_duration_minutes
              )}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function MarketplaceHome({
  initialPage,
  catalog,
  instructors = [],
  featuredInstructorsSlot,
  jobBoardSlot,
}: {
  initialPage?: StudentRequestPage;
  catalog: LearningCatalog;
  instructors?: PublicTutorProfile[];
  featuredInstructorsSlot?: ReactNode;
  jobBoardSlot?: ReactNode;
}) {
  const catalogSkills = catalog.categories.flatMap((category) =>
    category.skills.map((skill) => skill.name)
  );
  const profileSkills = instructors.flatMap((instructor) => instructor.subjects);
  const additionalSkills = Array.from(
    new Map(
      [...catalogSkills, ...profileSkills]
        .filter((name) => !FEATURED_SUBJECTS.some((subject) => subject.toLowerCase() === name.toLowerCase()))
        .map((name) => [name.toLowerCase(), name])
    ).values()
  ).sort((left, right) => left.localeCompare(right));

  const faqStructuredData = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  }).replace(/</g, "\\u003c");

  return (
    <>
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-bold text-[#0C6506]">
              <Sparkles className="h-3.5 w-3.5" /> Learn and teach, your way
            </p>
            <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-[#191D1F] sm:text-5xl">
              Find the Right Teacher. Learn Anything. Anywhere.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#475569]">
              Discover experienced online teachers, home tutors, private tutors and skilled instructors on ChalkUp.
              Find educators for Mathematics, Physics, Chemistry, English, Programming, Music and more. Explore
              teaching options based on your subject, location and learning preferences.
            </p>
            <form
              action="/tutors"
              className="mt-6 flex max-w-xl flex-col gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-2 sm:flex-row"
            >
              <label className="sr-only" htmlFor="marketplace-search">
                Search for a teacher, subject, or skill
              </label>
              <input
                id="marketplace-search"
                type="search"
                name="q"
                maxLength={100}
                placeholder="Search a subject, skill, or teacher"
                className="min-w-0 flex-1 rounded-lg bg-transparent px-3 py-2 text-sm outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0F8014]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]"
              >
                Find a Teacher <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/tutors"
                className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
              >
                Find a Teacher
              </Link>
              <Link
                href="/tutors?mode=Online"
                className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
              >
                Find Online Tutors
              </Link>
              <Link
                href="/auth/sign-up?next=%2Ftutor%2Fprofile"
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-[#0C6506] hover:bg-emerald-50"
              >
                Become a Teacher
              </Link>
            </div>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-5 sm:p-7">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#475569]">
              Explore popular subjects
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {FEATURED_SUBJECTS.slice(0, 6).map((subject) => (
                <Link
                  key={subject}
                  href={subjectHref(subject)}
                  className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-3 text-sm font-semibold text-[#191D1F] hover:border-emerald-300 hover:text-[#0C6506]"
                >
                  <BookOpen className="h-4 w-4 shrink-0 text-[#0F8014]" />
                  {subject}
                </Link>
              ))}
            </div>
            <Link
              href="/tutors"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0C6506] hover:underline"
            >
              Browse all teachers <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="subjects-heading" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">Subject discovery</p>
          <h2 id="subjects-heading" className="mt-1 text-2xl font-extrabold tracking-tight">
            Find the Best Teachers for Every Subject
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Search for a tuition teacher, private tutor, or specialist instructor by subject. Choose a subject to
            see matching teacher profiles and available teaching options.
          </p>
        </div>
        <ul className="mt-5 flex flex-wrap gap-2">
          {[...FEATURED_SUBJECTS, ...additionalSkills].map((subject) => (
            <li key={subject}>
              <Link
                href={subjectHref(subject)}
                className="inline-flex rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-semibold text-[#191D1F] hover:border-emerald-300 hover:text-[#0C6506]"
              >
                {subject}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-[#475569]">
          Looking for another skill?{" "}
          <Link href="/tutors" className="font-semibold text-[#0C6506] hover:underline">
            Search all available teacher profiles
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="local-tutors-heading" className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">In-person tuition</p>
            <h2 id="local-tutors-heading" className="mt-1 text-2xl font-extrabold tracking-tight">
              Find Home Tutors Near You in India
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569]">
              Search teacher profiles by city and select in-person teaching to explore local home tutors and
              tuition teachers. Check each educator’s service area and confirm location and availability directly.
            </p>
          </div>
          <form action="/tutors" className="flex w-full flex-col gap-2 sm:flex-row md:w-auto">
            <label className="sr-only" htmlFor="local-tutor-city">
              Enter your city to find home tutors
            </label>
            <div className="relative min-w-0 flex-1 md:w-56">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                id="local-tutor-city"
                type="search"
                name="city"
                maxLength={80}
                placeholder="Enter your city"
                className="w-full rounded-lg border border-[#E5E7EB] bg-[#FAF9F6] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#0F8014]"
              />
            </div>
            <input type="hidden" name="mode" value="In-Person" />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]"
            >
              Search local tutors <Search className="h-4 w-4" />
            </button>
          </form>
          <nav aria-label="Tutor pages by city" className="md:col-span-2">
            <p className="text-sm font-semibold text-[#191D1F]">Browse tutor pages by city</p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              {CITY_LANDINGS.map((city) => (
                <li key={city.slug}>
                  <Link
                    href={`/tutors/${city.slug}`}
                    className="text-sm font-medium text-[#0C6506] hover:underline"
                  >
                    Tutors in {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <section aria-labelledby="online-tutors-heading" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-5 rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">Learn online</p>
            <h2 id="online-tutors-heading" className="mt-1 text-2xl font-extrabold tracking-tight">
              Learn from the Best Online Teachers Across India
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
              Explore online teachers and tutors across India without limiting your search to your neighbourhood.
              Compare the subjects, experience, listed fees, and online teaching options on each profile, then
              contact educators to discuss your learning goals.
            </p>
          </div>
          <Link
            href="/tutors?mode=Online"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]"
          >
            Browse online tutors <Monitor className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section id="instructors" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">Teacher directory</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight">Explore educator profiles</h2>
            <p className="mt-1 text-sm text-[#475569]">
              Compare skills, location, teaching mode, and listed rates.
            </p>
          </div>
          <Link
            href="/tutors"
            className="hidden items-center gap-1 text-sm font-semibold text-[#0C6506] hover:underline sm:inline-flex"
          >
            See all teachers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {featuredInstructorsSlot ?? <FeaturedInstructorsList instructors={instructors} />}
      </section>

      <section aria-labelledby="teacher-growth-heading" className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <span className="rounded-xl bg-emerald-50 p-3 text-[#0F8014]">
                <GraduationCap className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">For educators</p>
                <h2 id="teacher-growth-heading" className="mt-1 text-2xl font-extrabold tracking-tight">
                  Are You a Teacher? Find Students and Grow Your Teaching Career with ChalkUp.
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
                  Create an instructor profile, add the subjects and skills you teach, describe your teaching
                  experience, list your fees, and choose online, in-person, or both formats. Your profile helps
                  prospective students understand what you offer, and ChalkUp’s learning requirements and
                  instructor tools help teachers connect with learners.
                </p>
                <ul className="mt-4 grid gap-2 text-sm text-[#475569] sm:grid-cols-2">
                  <li className="flex items-start gap-2">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#0F8014]" />
                    List your subjects and teaching skills
                  </li>
                  <li className="flex items-start gap-2">
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[#0F8014]" />
                    Share your teaching experience
                  </li>
                  <li className="flex items-start gap-2">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#0F8014]" />
                    Set your rates and teaching format
                  </li>
                  <li className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0F8014]" />
                    Connect with prospective students
                  </li>
                </ul>
                <Link
                  href="/auth/sign-up?next=%2Ftutor%2Fprofile"
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]"
                >
                  Create your teacher profile <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="why-chalkup-heading" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">A marketplace for both sides</p>
          <h2 id="why-chalkup-heading" className="mt-1 text-2xl font-extrabold tracking-tight">
            Why ChalkUp?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            ChalkUp brings teacher discovery and learning requirements together, so learners can explore educators
            and teachers can find students looking for instruction.
          </p>
        </div>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <li className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <Search className="h-5 w-5 text-[#0F8014]" aria-hidden="true" />
            <h3 className="mt-3 font-bold">Search by what matters</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#475569]">
              Explore profiles by subject, city, teaching mode, and listed rates.
            </p>
          </li>
          <li className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <BookOpen className="h-5 w-5 text-[#0F8014]" aria-hidden="true" />
            <h3 className="mt-3 font-bold">Compare public profiles</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#475569]">
              Review each educator’s listed skills, experience, teaching preferences, and available profile details.
            </p>
          </li>
          <li className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <Users className="h-5 w-5 text-[#0F8014]" aria-hidden="true" />
            <h3 className="mt-3 font-bold">Connect as a learner or teacher</h3>
            <p className="mt-1 text-sm leading-relaxed text-[#475569]">
              Learners can share what they want to learn; teachers can browse open requirements and use instructor
              response tools.
            </p>
          </li>
        </ul>
      </section>

      <section aria-labelledby="faq-heading" className="bg-white">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: faqStructuredData }}
          />
          <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">Questions and answers</p>
          <h2 id="faq-heading" className="mt-1 text-2xl font-extrabold tracking-tight">
            Frequently Asked Questions
          </h2>
          <dl className="mt-5 divide-y divide-[#E5E7EB] rounded-xl border border-[#E5E7EB] bg-white px-5">
            {FAQS.map(({ question, answer }) => (
              <div key={question} className="py-4">
                <dt className="font-bold text-[#191D1F]">{question}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-[#475569]">{answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {jobBoardSlot ?? (initialPage ? <StudentJobBoard initialPage={initialPage} catalog={catalog} /> : null)}
    </>
  );
}
