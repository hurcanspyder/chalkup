import Link from "next/link";
import {
  ArrowRight,
  GraduationCap,
  MapPin,
  Monitor,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { formatInstructorRate } from "@/lib/pricing";
import { absoluteUrl } from "@/lib/seo";
import type { PublicTutorProfile } from "@/lib/types";
import type { SubjectLandingConfig } from "@/lib/subject-landings";

export function SubjectLandingPage({
  landing,
  categoryName,
  instructors,
  instructorCount,
  openRequirementCount,
  relatedLandings,
}: {
  landing: SubjectLandingConfig;
  categoryName: string;
  instructors: PublicTutorProfile[];
  instructorCount: number;
  openRequirementCount: number;
  relatedLandings: SubjectLandingConfig[];
}) {
  const displayedInstructors = instructors.slice(0, 12);
  const onlineCount = instructors.filter(
    (instructor) =>
      instructor.teaching_mode === "Online" || instructor.teaching_mode === "Both"
  ).length;
  const inPersonCount = instructors.filter(
    (instructor) =>
      instructor.teaching_mode === "In-Person" || instructor.teaching_mode === "Both"
  ).length;
  const pageUrl = absoluteUrl(`/learn/${landing.categorySlug}/${landing.skillSlug}`);
  const structuredData = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: landing.heading,
        description: landing.description,
        url: pageUrl,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: instructorCount,
          itemListElement: displayedInstructors.map((instructor, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: absoluteUrl(`/tutors/${instructor.slug}`),
            name: instructor.full_name,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Teachers", item: absoluteUrl("/tutors") },
          { "@type": "ListItem", position: 3, name: landing.name, item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: landing.faqs.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  }).replace(/</g, "\\u003c");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />

      <nav aria-label="Breadcrumb" className="text-sm text-[#64748B]">
        <Link href="/" className="hover:text-[#0C6506]">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/tutors" className="hover:text-[#0C6506]">Teachers</Link>
        <span className="mx-2">/</span>
        <span aria-current="page">{landing.name}</span>
      </nav>

      <header className="mt-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">
          {categoryName}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#191D1F]">
          {landing.heading}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#475569]">
          {landing.introduction}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="#teacher-list"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]"
          >
            Explore {landing.name} teachers <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/auth/sign-up?next=%2Ftutor%2Fprofile"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
          >
            <GraduationCap className="h-4 w-4" />
            Teach on ChalkUp
          </Link>
        </div>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.7fr)]">
        <section aria-labelledby="learning-topics-heading" className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h2 id="learning-topics-heading" className="text-xl font-bold text-[#191D1F]">
            What you can learn
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Learning goals depend on your experience, course, and the teacher you choose. You can discuss topics
            such as:
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#475569]">
            {landing.learningTopics.map((topic) => <li key={topic}>{topic}</li>)}
          </ul>
        </section>

        <section aria-labelledby="tutor-options-heading" className="rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-6">
          <h2 id="tutor-options-heading" className="text-xl font-bold text-[#191D1F]">
            Types of {landing.name} tutors
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#475569]">
            {landing.tutorTypes.map((type) => <li key={type}>{type}</li>)}
          </ul>
        </section>
      </div>

      <section aria-labelledby="teaching-options-heading" className="mt-8">
        <h2 id="teaching-options-heading" className="text-xl font-bold text-[#191D1F]">
          Online and in-person teaching options
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          Availability depends on the active teacher profiles currently listed for {landing.name}.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          <li className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4">
            <Monitor className="mt-0.5 h-5 w-5 shrink-0 text-[#0F8014]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold">Online</h3>
              <p className="mt-1 text-sm text-[#475569]">
                {onlineCount > 0
                  ? `${onlineCount} matching profile${onlineCount === 1 ? "" : "s"} list online teaching.`
                  : "No matching profiles currently list online teaching."}
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#0F8014]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold">In person</h3>
              <p className="mt-1 text-sm text-[#475569]">
                {inPersonCount > 0
                  ? `${inPersonCount} matching profile${inPersonCount === 1 ? "" : "s"} list in-person teaching.`
                  : "No matching profiles currently list in-person teaching."}
              </p>
            </div>
          </li>
        </ul>
      </section>

      <section id="teacher-list" aria-labelledby="teacher-list-heading" className="mt-9 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="teacher-list-heading" className="text-xl font-bold text-[#191D1F]">
              {landing.name} tutors and teachers on ChalkUp
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              {instructorCount} matching active teacher{instructorCount === 1 ? "" : "s"} ·{" "}
              {openRequirementCount} open learning requirement{openRequirementCount === 1 ? "" : "s"}
            </p>
          </div>
          <Link href="/tutors" className="text-sm font-semibold text-[#0C6506] hover:underline">
            Browse all teachers
          </Link>
        </div>

        {instructors.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6">
            <h3 className="font-semibold text-[#191D1F]">
              No {landing.name} teacher profiles are listed yet.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              You can post a learning requirement so instructors can learn what support you are looking for.
            </p>
            <Link
              href="/post-requirement"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]"
            >
              Post a learning requirement <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {displayedInstructors.map((instructor) => (
              <li key={instructor.id} className="rounded-xl border border-[#E5E7EB] bg-white p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={instructor.full_name} src={instructor.avatar_url} size="md" />
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-[#191D1F]">{instructor.full_name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-[#64748B]">
                      <MapPin className="h-3 w-3" />
                      {instructor.city}
                      {instructor.state ? `, ${instructor.state}` : ""}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm font-semibold text-[#191D1F]">{instructor.headline}</p>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#475569]">{instructor.bio}</p>
                <p className="mt-3 text-xs text-[#64748B]">
                  {instructor.subjects.join(" · ")}
                </p>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3">
                  <span className="text-sm font-bold text-[#0C6506]">
                    {formatInstructorRate(
                      instructor.hourly_fee,
                      instructor.pricing_unit,
                      instructor.session_duration_minutes
                    )}
                  </span>
                  <Link
                    href={`/tutors/${instructor.slug}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#0C6506] hover:underline"
                  >
                    View profile and contact <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="subject-faq-heading" className="mt-10 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <h2 id="subject-faq-heading" className="text-xl font-bold text-[#191D1F]">
          Frequently asked questions about {landing.name}
        </h2>
        <dl className="mt-4 divide-y divide-[#E5E7EB]">
          {landing.faqs.map(({ question, answer }) => (
            <div key={question} className="py-4 first:pt-0 last:pb-0">
              <dt className="font-semibold text-[#191D1F]">{question}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-[#475569]">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      {relatedLandings.length > 0 && (
        <nav aria-label={`Related subjects to ${landing.name}`} className="mt-9">
          <h2 className="text-xl font-bold text-[#191D1F]">Related subjects</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {relatedLandings.map((related) => (
              <li key={`${related.categorySlug}/${related.skillSlug}`}>
                <Link
                  href={`/learn/${related.categorySlug}/${related.skillSlug}`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-semibold text-[#191D1F] hover:border-emerald-300 hover:text-[#0C6506]"
                >
                  {related.name} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

    </main>
  );
}
