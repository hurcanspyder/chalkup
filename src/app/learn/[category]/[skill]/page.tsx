import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, MapPin } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { formatInstructorRate } from "@/lib/pricing";
import { getLearningCatalog, listStudentRequestPage, listTutors } from "@/lib/db";

export const dynamic = "force-dynamic";
const MIN_INSTRUCTORS = 3;
const MIN_OPEN_REQUIREMENTS = 3;

async function getLandingData(categorySlug: string, skillSlug: string) {
  const catalog = await getLearningCatalog();
  const category = catalog.categories.find((item) => item.slug === categorySlug);
  const skill = category?.skills.find((item) => item.slug === skillSlug);
  if (!category || !skill) return null;

  const [instructors, requests] = await Promise.all([
    listTutors({ subject: skill.name }),
    listStudentRequestPage({ skillNames: [skill.name] }, null, 1, 12),
  ]);
  if (instructors.length < MIN_INSTRUCTORS || requests.total < MIN_OPEN_REQUIREMENTS) return null;
  return { category, skill, instructors: instructors.slice(0, 12), requests };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; skill: string }>;
}): Promise<Metadata> {
  const { category, skill } = await params;
  const data = await getLandingData(category, skill);
  if (!data) {
    return {
      title: "Learning page unavailable",
      robots: { index: false, follow: false },
    };
  }
  const title = `${data.skill.name} Instructors and Learning Requests`;
  const description = `Compare ${data.skill.name} instructors by teaching format, location, and rates. Browse current learner requirements and find tutoring options on ChalkUp.`;
  return {
    title,
    description: description.slice(0, 160),
    alternates: { canonical: `/learn/${data.category.slug}/${data.skill.slug}` },
    openGraph: {
      title,
      description: description.slice(0, 160),
      url: `https://chalkup.online/learn/${data.category.slug}/${data.skill.slug}`,
    },
  };
}

export default async function SkillLandingPage({
  params,
}: {
  params: Promise<{ category: string; skill: string }>;
}) {
  const { category, skill } = await params;
  const data = await getLandingData(category, skill);
  if (!data) notFound();

  const pageUrl = `https://chalkup.online/learn/${data.category.slug}/${data.skill.slug}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${data.skill.name} instructors and learning requests`,
    url: pageUrl,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://chalkup.online" },
        { "@type": "ListItem", position: 2, name: data.category.name, item: `https://chalkup.online/learn/${data.category.slug}` },
        { "@type": "ListItem", position: 3, name: data.skill.name, item: pageUrl },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: data.instructors.map((instructor, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `https://chalkup.online/tutors/${instructor.slug}`,
        name: instructor.full_name,
      })),
    },
  };
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav aria-label="Breadcrumb" className="text-sm text-[#64748B]">
        <Link href="/" className="hover:text-[#0C6506]">Home</Link>
        <span className="mx-2">/</span>
        <span>{data.category.name}</span>
        <span className="mx-2">/</span>
        <span aria-current="page">{data.skill.name}</span>
      </nav>
      <header className="mt-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">{data.category.name}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{data.skill.name} instructors and learner requests</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Compare active ChalkUp instructor profiles by skills, availability, format, location, and rates. Browse current learner requirements to find a suitable way to teach or learn {data.skill.name}.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={`/tutors?subject=${encodeURIComponent(data.skill.name)}`} className="rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]">Compare instructors</Link>
          <Link href="/post-requirement" className="rounded-lg border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold hover:bg-[#FAF9F6]">Post a learning requirement</Link>
        </div>
      </header>

      <section className="mt-8">
        <div className="flex items-end justify-between gap-3"><div><h2 className="text-xl font-bold">Instructors for {data.skill.name}</h2><p className="mt-1 text-sm text-[#64748B]">{data.instructors.length}+ matching instructor profiles</p></div><Link href={`/tutors?subject=${encodeURIComponent(data.skill.name)}`} className="text-sm font-semibold text-[#0C6506] hover:underline">View directory</Link></div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.instructors.map((instructor) => <Link key={instructor.id} href={`/tutors/${instructor.slug}`} className="rounded-xl border border-[#E5E7EB] bg-white p-4 hover:border-emerald-300"><div className="flex items-center gap-3"><Avatar name={instructor.full_name} src={instructor.avatar_url} size="md" /><div><p className="font-bold">{instructor.full_name}</p><p className="mt-1 flex items-center gap-1 text-xs text-[#64748B]"><MapPin className="h-3 w-3" />{instructor.city}</p></div></div><p className="mt-3 line-clamp-2 text-sm font-semibold">{instructor.headline}</p><p className="mt-3 text-sm font-bold text-[#0C6506]">{formatInstructorRate(instructor.hourly_fee, instructor.pricing_unit, instructor.session_duration_minutes)}</p></Link>)}
        </div>
      </section>

      <section className="mt-9">
        <div className="flex items-end justify-between gap-3"><div><h2 className="text-xl font-bold">Open {data.skill.name} learning requests</h2><p className="mt-1 text-sm text-[#64748B]">{data.requests.total} current requirements</p></div><Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0C6506] hover:underline">Browse all requests <ArrowRight className="h-4 w-4" /></Link></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {data.requests.requests.map((request) => <article key={request.id} className="rounded-xl border border-[#E5E7EB] bg-white p-4"><h3 className="font-semibold">{request.headline}</h3><p className="mt-1 text-sm text-[#475569]">{request.city} · {request.mode} · {request.budget_frequency}</p><p className="mt-2 line-clamp-2 text-sm text-[#64748B]">{request.description}</p></article>)}
        </div>
      </section>
    </main>
  );
}
