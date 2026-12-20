import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import {
  getLearningCatalog,
  listStudentRequestPage,
  listTutorsForSubject,
} from "@/lib/db";
import { absoluteUrl, createSeoMetadata } from "@/lib/seo";
import { SUBJECT_LANDINGS } from "@/lib/subject-landings";

export const dynamic = "force-dynamic";
const MIN_INSTRUCTORS = 3;
const MIN_OPEN_REQUIREMENTS = 3;

async function getCategoryData(slug: string) {
  const catalog = await getLearningCatalog();
  const category = catalog.categories.find((item) => item.slug === slug);
  if (!category) return null;
  const landings = SUBJECT_LANDINGS.filter((landing) => landing.categorySlug === slug);
  const skills = await Promise.all(
    landings.map(async (landing) => {
      const skill = category.skills.find((item) => item.slug === landing.skillSlug);
      const subjectNames = Array.from(
        new Set([...landing.subjectNames, ...(skill ? [skill.name] : [])])
      );
      const [instructors, requests] = await Promise.all([
        listTutorsForSubject(subjectNames, skill?.id),
        listStudentRequestPage({ skillNames: subjectNames }, null, 1, 1),
      ]);
      return {
        landing,
        instructors_count: instructors.length,
        requests_count: requests.total,
      };
    })
  );
  const qualitySkills = skills.filter(
    (item) =>
      item.instructors_count >= MIN_INSTRUCTORS &&
      item.requests_count >= MIN_OPEN_REQUIREMENTS
  );
  return qualitySkills.length > 0 ? { category, skills: qualitySkills } : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: slug } = await params;
  const data = await getCategoryData(slug);
  if (!data) return { title: "Learning category unavailable", robots: { index: false, follow: false } };
  return createSeoMetadata({
    title: `${data.category.name} Instructors and Learning Requests`,
    description: `Explore active ChalkUp instructor profiles and learner requests across ${data.category.name.toLowerCase()} skills.`,
    path: `/learn/${data.category.slug}`,
    openGraphTitle: `${data.category.name} Learning Marketplace`,
  });
}

export default async function LearningCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const data = await getCategoryData(slug);
  if (!data) notFound();

  const pageUrl = absoluteUrl(`/learn/${data.category.slug}`);
  const structuredData = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${data.category.name} learning marketplace`,
    url: pageUrl,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: data.category.name, item: pageUrl },
      ],
    },
  }).replace(/</g, "\\u003c");

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      <nav aria-label="Breadcrumb" className="text-sm text-[#64748B]"><Link href="/" className="hover:text-[#0C6506]">Home</Link><span className="mx-2">/</span><span aria-current="page">{data.category.name}</span></nav>
      <header className="mt-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">Learning category</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{data.category.name} instructors and learning requests</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#475569]">{data.category.description || `Explore active instructors and learner requirements across ${data.category.name.toLowerCase()} skills.`}</p>
      </header>
      <section className="mt-8">
        <h2 className="text-xl font-bold">Explore skills</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {data.skills.map(({ landing, instructors_count, requests_count }) => <Link key={`${landing.categorySlug}/${landing.skillSlug}`} href={`/learn/${landing.categorySlug}/${landing.skillSlug}`} className="flex items-center justify-between gap-4 rounded-xl border border-[#E5E7EB] bg-white p-4 hover:border-emerald-300"><div><p className="font-bold">{landing.name}</p><p className="mt-1 text-xs text-[#64748B]">{instructors_count} instructors · {requests_count} learner requirements</p></div><ArrowRight className="h-4 w-4 text-[#0F8014]" /></Link>)}
        </div>
      </section>
    </main>
  );
}
