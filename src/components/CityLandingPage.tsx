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
import {
  normalizeSubjectName,
  SUBJECT_LANDINGS,
  type SubjectLandingConfig,
} from "@/lib/subject-landings";
import type { CityLandingConfig } from "@/lib/city-landings";
import type { PublicTutorPage } from "@/lib/types";

export function CityLandingPage({
  city,
  page,
  subject,
}: {
  city: CityLandingConfig;
  page: PublicTutorPage;
  subject?: SubjectLandingConfig;
}) {
  const instructors = page.tutors;
  const onlineCount = instructors.filter(
    (instructor) =>
      instructor.teaching_mode === "Online" || instructor.teaching_mode === "Both"
  ).length;
  const inPersonCount = instructors.filter(
    (instructor) =>
      instructor.teaching_mode === "In-Person" || instructor.teaching_mode === "Both"
  ).length;
  const description = subject
    ? `Explore active ${subject.name} tutor profiles associated with ${city.name}. Compare listed subjects, locations, and lesson formats, then confirm availability directly with a teacher.`
    : city.description;
  const heading = subject
    ? `Find ${subject.name} Tutors in ${city.name}`
    : inPersonCount > 0
      ? `Find Home Tutors in ${city.name}`
      : onlineCount > 0
        ? `Find Online Tutors in ${city.name}`
        : `Find Tutors and Teachers in ${city.name}`;
  const subjectNames = Array.from(
    new Set(instructors.flatMap((instructor) => instructor.subjects))
  ).sort((a, b) => a.localeCompare(b));
  const subjectLandingByName = new Map(
    SUBJECT_LANDINGS.flatMap((landing) =>
      landing.subjectNames.map((name) => [normalizeSubjectName(name), landing] as const)
    )
  );
  const subjectLinks = subjectNames.map((name) => {
    const landing = subjectLandingByName.get(normalizeSubjectName(name));
    return {
      label: name,
      href: landing
        ? `/tutors/${landing.skillSlug}/${city.slug}`
        : `/tutors?${new URLSearchParams({ city: city.name, subject: name })}`,
    };
  });
  const globalSubjectLinks = SUBJECT_LANDINGS.slice(0, 6);
  const pageUrl = absoluteUrl(
    subject ? `/tutors/${subject.skillSlug}/${city.slug}` : `/tutors/${city.slug}`
  );
  const faqs = subject
    ? [
        {
          question: `How can I find a ${subject.name} tutor in ${city.name}?`,
          answer: `Review the active ${subject.name} teacher profiles listed on this page. Compare their profile details and contact a teacher to confirm lesson location, schedule, and availability.`,
        },
        {
          question: `Are online ${subject.name} lessons available in ${city.name}?`,
          answer:
            onlineCount > 0
              ? `Some matching profiles currently list online teaching. Check each profile and confirm the lesson format with the teacher.`
              : `No matching profile currently shown lists online teaching in this location. You can also browse online ${subject.name} teachers across India.`,
        },
        {
          question: `Can I find in-person ${subject.name} classes in ${city.name}?`,
          answer:
            inPersonCount > 0
              ? `Some matching profiles currently list in-person teaching. Contact a teacher to confirm the neighbourhood and service area.`
              : `No matching profile currently shown lists in-person teaching here. Check the directory for updated listings or consider online lessons.`,
        },
      ]
    : [
        {
          question: `How can I find a home tutor in ${city.name}?`,
          answer: `Review the active teacher profiles on this page, select educators whose profiles list in-person teaching, and contact them to confirm their service area and availability.`,
        },
        {
          question: `Can I find online tutors in ${city.name}?`,
          answer:
            onlineCount > 0
              ? `Some profiles associated with ${city.name} currently list online teaching. Compare their subjects and contact a teacher to confirm availability.`
              : `No profile currently shown for ${city.name} lists online teaching. You can browse online tutors across India as an alternative.`,
        },
        {
          question: `Which subjects can I find tutors for in ${city.name}?`,
          answer:
            subjectNames.length > 0
              ? `The profiles currently shown list subjects including ${subjectNames.join(", ")}. Check each profile for its exact teaching experience and availability.`
              : `Subject availability depends on current teacher profiles. Check this page for new listings or browse subject pages across ChalkUp.`,
        },
        {
          question: `Do tutors serve every neighbourhood in ${city.name}?`,
          answer: `Not necessarily. Check each profile's listed location and service areas, then contact the teacher to confirm whether they can teach in your neighbourhood.`,
        },
      ];
  const structuredData = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: heading,
        description,
        url: pageUrl,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: page.total,
          itemListElement: instructors.map((instructor, index) => ({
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
          {
            "@type": "ListItem",
            position: 3,
            name: subject ? subject.name : city.name,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(({ question, answer }) => ({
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
        {subject && (
          <>
            <Link
              href={`/learn/${subject.categorySlug}/${subject.skillSlug}`}
              className="hover:text-[#0C6506]"
            >
              {subject.name}
            </Link>
            <span className="mx-2">/</span>
          </>
        )}
        <span aria-current="page">{city.name}</span>
      </nav>

      <header className="mt-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">
          {city.state ? `${city.name}, ${city.state}` : city.name}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#191D1F]">
          {heading}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#475569]">
          {subject ? description : city.introduction}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="#teacher-list"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]"
          >
            Browse {subject ? `${subject.name} ` : ""}tutor profiles
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={`/tutors?${new URLSearchParams({ city: city.name })}`}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
          >
            Search tutors in {city.name}
          </Link>
          <Link
            href="/auth/sign-up?next=%2Ftutor%2Fprofile"
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-[#0C6506] hover:bg-emerald-50"
          >
            <GraduationCap className="h-4 w-4" />
            Teach on ChalkUp
          </Link>
        </div>
      </header>

      <section aria-labelledby="format-heading" className="mt-8">
        <h2 id="format-heading" className="text-xl font-bold text-[#191D1F]">
          Teaching options in {city.name}
        </h2>
        <p className="mt-2 text-sm text-[#475569]">
          Counts reflect the active profiles shown on this page. Check with each educator to confirm current availability.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          <li className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4">
            <Monitor className="mt-0.5 h-5 w-5 shrink-0 text-[#0F8014]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold">Online</h3>
              <p className="mt-1 text-sm text-[#475569]">
                {onlineCount > 0
                  ? `${onlineCount} profile${onlineCount === 1 ? "" : "s"} shown list online teaching.`
                  : "No profile shown currently lists online teaching."}
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#0F8014]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold">In person</h3>
              <p className="mt-1 text-sm text-[#475569]">
                {inPersonCount > 0
                  ? `${inPersonCount} profile${inPersonCount === 1 ? "" : "s"} shown list in-person teaching.`
                  : "No profile shown currently lists in-person teaching."}
              </p>
            </div>
          </li>
        </ul>
        {onlineCount === 0 && (
          <p className="mt-3 text-sm text-[#475569]">
            Looking for an online option?{" "}
            <Link
              href={`/tutors?${new URLSearchParams({
                ...(subject ? { subject: subject.name } : {}),
                mode: "Online",
              })}`}
              className="font-semibold text-[#0C6506] hover:underline"
            >
              Browse online {subject ? `${subject.name} ` : ""}tutors across India
            </Link>
            .
          </p>
        )}
      </section>

      {subjectNames.length > 0 ? (
        <nav aria-label={`Subjects taught in ${city.name}`} className="mt-8">
          <h2 className="text-xl font-bold text-[#191D1F]">
            Subjects listed by teachers in {city.name}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {subjectLinks.map((item) => (
              <Link
                key={`${item.label}-${item.href}`}
                href={item.href}
                className="rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-sm font-medium text-[#0C6506] hover:bg-[#FAF9F6]"
              >
                {item.label} tutors in {city.name}
              </Link>
            ))}
          </div>
        </nav>
      ) : (
        <nav aria-label="Related subjects" className="mt-8">
          <h2 className="text-xl font-bold text-[#191D1F]">
            Explore tutor pages by subject
          </h2>
          <p className="mt-2 text-sm text-[#475569]">
            These subject pages cover teacher profiles across ChalkUp; local availability depends on the profiles listed for {city.name}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {globalSubjectLinks.map((landing) => (
              <Link
                key={landing.skillSlug}
                href={`/learn/${landing.categorySlug}/${landing.skillSlug}`}
                className="rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-sm font-medium text-[#0C6506] hover:bg-[#FAF9F6]"
              >
                {landing.name}
              </Link>
            ))}
          </div>
        </nav>
      )}

      <section id="teacher-list" aria-labelledby="teacher-list-heading" className="mt-9 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="teacher-list-heading" className="text-xl font-bold text-[#191D1F]">
              {subject ? `${subject.name} tutors` : "Local teacher profiles"} in {city.name}
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              {page.total} matching active profile{page.total === 1 ? "" : "s"}
            </p>
          </div>
          <Link href={`/tutors?${new URLSearchParams({ city: city.name })}`} className="text-sm font-semibold text-[#0C6506] hover:underline">
            Open the tutor directory
          </Link>
        </div>

        {instructors.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6">
            <h3 className="font-semibold text-[#191D1F]">
              No active tutor profiles currently list {city.name}.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Check back as educators update their locations, or browse online teachers available across India.
            </p>
            <Link
              href={`/tutors?mode=Online${subject ? `&subject=${encodeURIComponent(subject.name)}` : ""}`}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]"
            >
              Browse online tutors <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {instructors.map((instructor) => (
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
                <p className="mt-3 text-xs text-[#64748B]">{instructor.subjects.join(" · ")}</p>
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
                    View profile <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="city-faq-heading" className="mt-10 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <h2 id="city-faq-heading" className="text-xl font-bold text-[#191D1F]">
          {subject ? `${subject.name} tutors in ${city.name}: FAQs` : `Tutors in ${city.name}: FAQs`}
        </h2>
        <dl className="mt-4 divide-y divide-[#E5E7EB]">
          {faqs.map(({ question, answer }) => (
            <div key={question} className="py-4 first:pt-0 last:pb-0">
              <dt className="font-semibold text-[#191D1F]">{question}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-[#475569]">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
