import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LEARNING_GUIDES } from "@/lib/guides";
import { createSeoMetadata } from "@/lib/seo";

export const metadata: Metadata = createSeoMetadata({
  title: "Learning Guides for Students and Tutors",
  description: "Practical guides to choosing an instructor, preparing for lessons, and making learning sessions more useful.",
  path: "/guides",
});

export default function GuidesPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="rounded-2xl border border-[#E5E7EB] bg-white p-7 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">ChalkUp learning resources</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Guides for better learning sessions</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#475569]">Straightforward checklists and preparation ideas for learners and instructors using online or in-person tutoring.</p>
      </header>
      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        {LEARNING_GUIDES.map((guide) => <Link key={guide.slug} href={`/guides/${guide.slug}`} className="rounded-xl border border-[#E5E7EB] bg-white p-5 hover:border-emerald-300"><p className="text-xs font-semibold text-[#0F8014]">Learning guide</p><h2 className="mt-2 text-lg font-bold">{guide.title}</h2><p className="mt-2 text-sm leading-relaxed text-[#64748B]">{guide.description}</p><span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0C6506]">Read guide <ArrowRight className="h-4 w-4" /></span></Link>)}
      </section>
    </main>
  );
}
