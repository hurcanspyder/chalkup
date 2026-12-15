import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLearningGuide } from "@/lib/guides";
import { LEARNING_GUIDES } from "@/lib/guides";

export const dynamic = "force-static";

export function generateStaticParams() {
  return LEARNING_GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getLearningGuide(slug);
  if (!guide) return { title: "Guide not found", robots: { index: false, follow: true } };
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/guides/${guide.slug}` },
    openGraph: { title: guide.title, description: guide.description, url: `https://chalkup.online/guides/${guide.slug}` },
  };
}

export default async function LearningGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getLearningGuide(slug);
  if (!guide) notFound();

  const url = `https://chalkup.online/guides/${guide.slug}`;
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    dateModified: guide.updatedAt,
    author: { "@type": "Organization", name: "ChalkUp", url: "https://chalkup.online" },
    publisher: { "@type": "Organization", name: "ChalkUp", url: "https://chalkup.online" },
    mainEntityOfPage: url,
  }).replace(/</g, "\\u003c");

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav aria-label="Breadcrumb" className="text-sm text-[#64748B]"><Link href="/" className="hover:text-[#0C6506]">Home</Link><span className="mx-2">/</span><Link href="/guides" className="hover:text-[#0C6506]">Guides</Link><span className="mx-2">/</span><span aria-current="page">{guide.title}</span></nav>
      <article className="mt-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-9">
        <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">Learning guide</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{guide.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#475569]">{guide.description}</p>
        {guide.sections.map((section) => <section key={section.heading} className="mt-7"><h2 className="text-xl font-bold">{section.heading}</h2>{section.paragraphs.map((paragraph) => <p key={paragraph} className="mt-3 text-[15px] leading-relaxed text-[#475569]">{paragraph}</p>)}{section.checklist && <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#475569]">{section.checklist.map((item) => <li key={item}>{item}</li>)}</ul>}</section>)}
        <div className="mt-8 flex flex-wrap gap-3 border-t border-[#E5E7EB] pt-5"><Link href="/tutors" className="rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]">Explore instructors</Link><Link href="/post-requirement" className="rounded-lg border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold hover:bg-[#FAF9F6]">Post a learning requirement</Link></div>
      </article>
    </main>
  );
}
