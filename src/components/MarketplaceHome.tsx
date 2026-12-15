import Link from "next/link";
import { ArrowRight, BookOpen, MapPin, Sparkles } from "lucide-react";
import { formatInstructorRate } from "@/lib/pricing";
import type { LearningCatalog, PublicTutorProfile, StudentRequestPage } from "@/lib/types";
import { StudentJobBoard } from "./StudentJobBoard";
import { Avatar } from "./Avatar";

export function MarketplaceHome({
  initialPage,
  catalog,
  instructors,
}: {
  initialPage: StudentRequestPage;
  catalog: LearningCatalog;
  instructors: PublicTutorProfile[];
}) {
  const catalogSkills = catalog.categories.flatMap((category) =>
    category.skills.slice(0, 3).map((skill) => ({
      name: skill.name,
      href: `/tutors?subject=${encodeURIComponent(skill.name)}`,
    }))
  );
  const fallbackSkills = Array.from(new Set(instructors.flatMap((instructor) => instructor.subjects)))
    .slice(0, 9)
    .map((name) => ({ name, href: `/tutors?subject=${encodeURIComponent(name)}` }));
  const skills = (catalogSkills.length > 0 ? catalogSkills : fallbackSkills).slice(0, 9);

  return (
    <>
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-bold text-[#0C6506]">
              <Sparkles className="h-3.5 w-3.5" /> Learn and teach, your way
            </p>
            <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-[#191D1F] sm:text-5xl">
              Find the right instructor. Make your next skill count.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#475569]">
              Explore real instructor profiles, compare teaching formats and rates, or share what you want to learn with ChalkUp’s learning marketplace.
            </p>
            <form action="/tutors" className="mt-6 flex max-w-xl flex-col gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-2 sm:flex-row">
              <label className="sr-only" htmlFor="marketplace-search">Search instructors and skills</label>
              <input id="marketplace-search" name="q" placeholder="Search a skill, subject, or instructor" className="min-w-0 flex-1 rounded-lg bg-transparent px-3 py-2 text-sm outline-none" />
              <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]">
                Explore instructors <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/post-requirement" className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]">Post a learning requirement</Link>
              <Link href="/#requirements" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-[#0C6506] hover:bg-emerald-50">Browse open requests</Link>
            </div>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-5 sm:p-7">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#475569]">Explore popular skills</h2>
            {skills.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {skills.map((skill) => (
                  <Link key={`${skill.name}-${skill.href}`} href={skill.href} className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-3 text-sm font-semibold text-[#191D1F] hover:border-emerald-300 hover:text-[#0C6506]">
                    <BookOpen className="h-4 w-4 shrink-0 text-[#0F8014]" />{skill.name}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#64748B]">Browse the instructor directory to explore current skills.</p>
            )}
            <Link href="/tutors" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0C6506] hover:underline">Browse all instructors <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <section id="instructors" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#0F8014]">Instructor directory</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight">Explore educator profiles</h2>
            <p className="mt-1 text-sm text-[#475569]">Compare skills, location, teaching mode, and listed rates.</p>
          </div>
          <Link href="/tutors" className="hidden items-center gap-1 text-sm font-semibold text-[#0C6506] hover:underline sm:inline-flex">See all <ArrowRight className="h-4 w-4" /></Link>
        </div>
        {instructors.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-[#64748B]">Instructor profiles will appear here as educators join ChalkUp.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {instructors.map((instructor) => (
              <Link key={instructor.id} href={`/tutors/${instructor.slug}`} className="rounded-xl border border-[#E5E7EB] bg-white p-4 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-sm">
                <div className="flex items-center gap-3">
                  <Avatar name={instructor.full_name} src={instructor.avatar_url} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-bold">{instructor.full_name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#64748B]"><MapPin className="h-3 w-3" />{instructor.city}</p>
                  </div>
                  {instructor.reviews_count > 0 && <span className="ml-auto text-xs font-bold text-[#0C6506]">{instructor.rating.toFixed(1)} ★</span>}
                </div>
                <p className="mt-3 line-clamp-2 text-sm font-semibold">{instructor.headline}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="line-clamp-1 text-xs text-[#64748B]">{instructor.subjects.slice(0, 3).join(" · ")}</span>
                  <span className="shrink-0 text-sm font-bold text-[#0C6506]">{formatInstructorRate(instructor.hourly_fee, instructor.pricing_unit, instructor.session_duration_minutes)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <StudentJobBoard initialPage={initialPage} catalog={catalog} />
    </>
  );
}
