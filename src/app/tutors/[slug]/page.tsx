import React from "react";
import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Clock,
  GraduationCap,
  Languages,
  MapPin,
  Star,
} from "lucide-react";
import { CityLandingPage } from "@/components/CityLandingPage";
import {
  cityNameFromSlug,
  createCityLandingConfig,
  getCityLandingConfigForName,
  getCityLandingConfigForSlug,
  slugifyCityName,
} from "@/lib/city-landings";
import { getTutorBySlug, listTutorPage } from "@/lib/db";
import { formatInstructorRate } from "@/lib/pricing";
import { Avatar } from "@/components/Avatar";
import { RequestTutorBox } from "@/components/RequestTutorBox";
import { VerificationBadges } from "@/components/VerificationBadges";
import { InstructorProfileActions } from "@/components/InstructorProfileActions";
import { createSeoMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

const MIN_INSTRUCTORS_TO_INDEX = 3;

const getTutorRouteData = cache(async (slug: string) => {
  const tutor = await getTutorBySlug(slug);
  if (tutor) return { kind: "tutor" as const, tutor };

  const configuredCity = getCityLandingConfigForSlug(slug);
  if (configuredCity) {
    const page = await listTutorPage({ cityNames: configuredCity.cityNames }, 1, 12);
    return { kind: "city" as const, city: configuredCity, page };
  }

  const cityName = cityNameFromSlug(slug);
  if (!cityName || cityName.toLowerCase() === "online") return null;
  const page = await listTutorPage({ city: cityName }, 1, 12);
  const matchingCityTutor = page.tutors.find(
    (profile) => slugifyCityName(profile.city) === slug
  );
  if (!matchingCityTutor) return null;

  const city =
    getCityLandingConfigForName(matchingCityTutor.city) ??
    createCityLandingConfig(slug, matchingCityTutor.city, matchingCityTutor.state ?? undefined);
  return { kind: "city" as const, city, page };
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getTutorRouteData(slug);
  if (!data) {
    return {
      title: "Instructor profile not found",
      robots: { index: false, follow: true },
    };
  }
  if (data.kind === "city") {
    const title = data.city.title;
    if (data.page.total < MIN_INSTRUCTORS_TO_INDEX) {
      return {
        title,
        description: data.city.description,
        robots: { index: false, follow: true },
      };
    }
    return createSeoMetadata({
      title,
      description: data.city.description,
      path: `/tutors/${data.city.slug}`,
    });
  }
  const tutor = data.tutor;

  const subjects = tutor.subjects.slice(0, 4).join(", ");
  const description =
    `${tutor.headline} in ${tutor.city}. Explore skills, teaching format, ` +
    `rates, availability, and contact this instructor on ChalkUp.`;

  return createSeoMetadata({
    title: `${tutor.full_name} — ${subjects || "Instructor"} in ${tutor.city}`,
    description: description.slice(0, 160),
    path: `/tutors/${tutor.slug}`,
    openGraphTitle: `${tutor.full_name} | Instructor Profile`,
  });
}

export default async function PublicTutorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getTutorRouteData(slug);

  if (!data) notFound();
  if (data.kind === "city") {
    return <CityLandingPage city={data.city} page={data.page} />;
  }
  const tutor = data.tutor;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10">
      <Link
        href="/tutors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#191D1F]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Instructor Directory
      </Link>

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Content */}
        <div className="lg:col-span-8 space-y-6">
          <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <Avatar name={tutor.full_name} src={tutor.avatar_url} size="xl" loading="eager" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-[#191D1F]">
                    {tutor.full_name}
                  </h1>
                </div>
                <p className="mt-1 text-base font-semibold text-[#475569]">
                  {tutor.headline}
                </p>
                <div className="mt-2">
                  <VerificationBadges verifications={tutor.verification_statuses} />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-4 text-sm text-[#475569]">
                  {tutor.reviews_count > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#191D1F]">
                      <Star className="h-4 w-4 fill-[#0F8014] text-[#0F8014]" />
                      {tutor.rating.toFixed(1)} ({tutor.reviews_count} reviews)
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-4 w-4" />
                    {tutor.years_experience} years teaching
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {tutor.city}
                    {tutor.state ? `, ${tutor.state}` : ""} ({tutor.teaching_mode})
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

            {(tutor.education || tutor.languages.length > 0) && (
              <div className="mt-6 pt-6 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 gap-4">
                {tutor.education && (
                  <div className="flex items-start gap-2.5">
                    <GraduationCap className="h-4 w-4 text-[#475569] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                        Qualifications & Certifications
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-[#191D1F]">
                        {tutor.education}
                      </p>
                    </div>
                  </div>
                )}

                {tutor.languages.length > 0 && (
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
                )}
              </div>
            )}

            {tutor.service_areas && tutor.service_areas.length > 0 && (
              <div className="mt-6 pt-6 border-t border-[#E5E7EB]">
                <h2 className="text-sm font-bold text-[#191D1F]">Service Areas</h2>
                <p className="mt-2 text-sm text-[#475569]">
                  {tutor.service_areas.join(", ")}
                </p>
              </div>
            )}

            {tutor.category_details?.details && (
              <div className="mt-6 pt-6 border-t border-[#E5E7EB]">
                <h2 className="text-sm font-bold text-[#191D1F]">
                  Skill-Specific Details
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#475569] whitespace-pre-line">
                  {tutor.category_details.details}
                </p>
              </div>
            )}

            {tutor.portfolio_items && tutor.portfolio_items.length > 0 && (
              <div className="mt-6 pt-6 border-t border-[#E5E7EB]">
                <h2 className="text-sm font-bold text-[#191D1F]">Portfolio</h2>
                <ul className="mt-2 space-y-2">
                  {tutor.portfolio_items.map((item) => (
                    <li key={item.id ?? item.external_url}>
                      <a
                        href={item.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-[#0C6506] hover:underline"
                      >
                        {item.caption || `${item.media_type === "video" ? "Video" : "Image"} portfolio`}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-[#E5E7EB]">
              <h2 className="text-sm font-bold text-[#191D1F]">Skills and Subjects</h2>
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

          {/* Learner Reviews */}
          <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <h2 className="text-base font-bold text-[#191D1F]">
              Learner Reviews ({tutor.reviews?.length ?? 0})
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
            <span className="text-sm font-medium text-[#475569]">Rate</span>
            <span className="text-2xl font-extrabold text-[#0F8014] tabular-nums">
              {formatInstructorRate(
                tutor.hourly_fee,
                tutor.pricing_unit,
                tutor.session_duration_minutes
              )}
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
            <InstructorProfileActions instructorProfileId={tutor.id} slug={tutor.slug} />
          </div>

          <div className="pt-2">
            <RequestTutorBox
              tutorId={tutor.id}
              tutorName={tutor.full_name}
              teachingMode={tutor.teaching_mode}
            />
          </div>

          <p className="text-xs text-center text-[#475569]">
            Direct response • Contact instructors about their listed rates
          </p>
        </aside>
      </div>
    </div>
  );
}
