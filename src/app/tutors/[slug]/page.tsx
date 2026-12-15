import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Clock,
  GraduationCap,
  Languages,
  MapPin,
  Star,
} from "lucide-react";
import { getTutorBySlug } from "@/lib/db";
import { formatInr } from "@/lib/pricing";
import { Avatar } from "@/components/Avatar";
import { RequestTutorBox } from "@/components/RequestTutorBox";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tutor = await getTutorBySlug(slug);
  if (!tutor) {
    return {
      title: "Tutor profile not found",
      robots: { index: false, follow: true },
    };
  }

  const subjects = tutor.subjects.slice(0, 4).join(", ");
  const description =
    `${tutor.headline} in ${tutor.city}. Explore subjects, teaching format, ` +
    `hourly rate, availability, and contact this tutor on Chalkup.`;

  return {
    title: `${tutor.full_name} — ${subjects || "Tutor"} in ${tutor.city}`,
    description: description.slice(0, 160),
    alternates: { canonical: `/tutors/${tutor.slug}` },
    openGraph: {
      title: `${tutor.full_name} | Tutor Profile`,
      description: description.slice(0, 160),
      url: `https://chalkup.online/tutors/${tutor.slug}`,
    },
  };
}

export default async function PublicTutorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tutor = await getTutorBySlug(slug);

  if (!tutor) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10">
      <Link
        href="/tutors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#191D1F]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Tutor Directory
      </Link>

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Content */}
        <div className="lg:col-span-8 space-y-6">
          <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <Avatar name={tutor.full_name} src={tutor.avatar_url} size="xl" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-[#191D1F]">
                    {tutor.full_name}
                  </h1>
                  {tutor.verified && (
                    <span className="inline-flex items-center gap-1 rounded-[6px] border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-[#0F8014]">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified Educator
                    </span>
                  )}
                </div>
                <p className="mt-1 text-base font-semibold text-[#475569]">
                  {tutor.headline}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-4 text-sm text-[#475569]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#191D1F]">
                    <Star className="h-4 w-4 fill-[#0F8014] text-[#0F8014]" />
                    {tutor.rating.toFixed(1)} ({tutor.reviews_count} reviews)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-4 w-4" />
                    {tutor.years_experience} years teaching
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {tutor.city} ({tutor.teaching_mode})
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[#E5E7EB]">
              <h2 className="text-base font-bold text-[#191D1F]">About</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#475569] whitespace-pre-line">
                {tutor.bio}
              </p>
            </div>

            <div className="mt-6 pt-6 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-2.5">
                <GraduationCap className="h-4 w-4 text-[#475569] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Education & Credentials
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#191D1F]">
                    {tutor.education}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Languages className="h-4 w-4 text-[#475569] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Languages
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#191D1F]">
                    {tutor.languages.join(", ")}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[#E5E7EB]">
              <h2 className="text-sm font-bold text-[#191D1F]">Subjects Taught</h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {tutor.subjects.map((subject) => (
                  <span
                    key={subject}
                    className="rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-1 text-xs font-semibold text-[#191D1F]"
                  >
                    {subject}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Student Reviews */}
          <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <h2 className="text-base font-bold text-[#191D1F]">
              Student Reviews ({tutor.reviews?.length ?? 0})
            </h2>
            {!tutor.reviews || tutor.reviews.length === 0 ? (
              <p className="mt-3 text-sm text-[#475569]">
                No reviews published yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {tutor.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#191D1F]">
                          {rev.reviewer_name}
                        </p>
                        <p className="text-xs text-[#475569]">
                          {rev.reviewer_context}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E7EB] bg-white px-2 py-0.5 text-xs font-semibold text-[#191D1F]">
                        <Star className="h-3 w-3 fill-[#0F8014] text-[#0F8014]" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                      “{rev.comment}”
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Booking Sidebar */}
        <aside className="lg:col-span-4 rounded-[8px] border border-[#E5E7EB] bg-white p-6 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between border-b border-[#E5E7EB] pb-4">
            <span className="text-sm font-medium text-[#475569]">Hourly Rate</span>
            <span className="text-2xl font-extrabold text-[#0F8014] tabular-nums">
              ₹{formatInr(tutor.hourly_fee)}
              <span className="text-sm font-semibold text-[#475569]"> / hr</span>
            </span>
          </div>

          <div className="flex items-start gap-2.5 text-sm">
            <Clock className="h-4 w-4 text-[#475569] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Availability
              </p>
              <p className="mt-0.5 font-medium text-[#191D1F]">{tutor.availability}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-sm">
            <MapPin className="h-4 w-4 text-[#475569] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Teaching Format
              </p>
              <p className="mt-0.5 font-medium text-[#191D1F]">
                {tutor.teaching_mode} • {tutor.city}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <RequestTutorBox
              tutorId={tutor.id}
              tutorName={tutor.full_name}
              teachingMode={tutor.teaching_mode}
            />
          </div>

          <p className="text-xs text-center text-[#475569]">
            Direct response • No middleman commission on hourly tuition
          </p>
        </aside>
      </div>
    </div>
  );
}
