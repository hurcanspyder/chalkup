import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CityLandingPage } from "@/components/CityLandingPage";
import {
  cityNameFromSlug,
  createCityLandingConfig,
  getCityLandingConfigForSlug,
} from "@/lib/city-landings";
import { listTutorPage } from "@/lib/db";
import { createSeoMetadata } from "@/lib/seo";
import { SUBJECT_LANDINGS } from "@/lib/subject-landings";

export const dynamic = "force-dynamic";

const MIN_INSTRUCTORS_TO_INDEX = 3;

const getSubjectCityData = cache(async (subjectSlug: string, citySlug: string) => {
  const subject = SUBJECT_LANDINGS.find((landing) => landing.skillSlug === subjectSlug);
  if (!subject) return null;

  const configuredCity = getCityLandingConfigForSlug(citySlug);
  const city =
    configuredCity ??
    createCityLandingConfig(citySlug, cityNameFromSlug(citySlug));
  const page = await listTutorPage(
    {
      ...(configuredCity
        ? { cityNames: city.cityNames }
        : { city: city.name }),
      subjectNames: subject.subjectNames,
    },
    1,
    12
  );
  if (page.total === 0 && !configuredCity) return null;

  return {
    city,
    subject,
    page,
    indexable: page.total >= MIN_INSTRUCTORS_TO_INDEX,
  };
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; city: string }>;
}): Promise<Metadata> {
  const { slug, city } = await params;
  const data = await getSubjectCityData(slug, city);
  if (!data) {
    return {
      title: "Local tutor page unavailable",
      robots: { index: false, follow: false },
    };
  }
  const title = `${data.subject.name} Tutors in ${data.city.name} | ChalkUp`;
  const description =
    `Explore ${data.subject.name} tutors in ${data.city.name} on ChalkUp. Compare active teacher profiles by listed subjects, location, and teaching format, then confirm availability directly.`;
  if (!data.indexable) {
    return {
      title,
      description,
      robots: { index: false, follow: true },
    };
  }

  return createSeoMetadata({
    title,
    description,
    path: `/tutors/${data.subject.skillSlug}/${data.city.slug}`,
  });
}

export default async function SubjectCityLandingRoute({
  params,
}: {
  params: Promise<{ slug: string; city: string }>;
}) {
  const { slug, city } = await params;
  const data = await getSubjectCityData(slug, city);
  if (!data) notFound();

  return <CityLandingPage city={data.city} page={data.page} subject={data.subject} />;
}
