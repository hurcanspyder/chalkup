import type { MetadataRoute } from "next";
import {
  getLearningCatalog,
  listStudentRequestPage,
  listTutors,
  listTutorsForSubject,
} from "@/lib/db";
import { LEARNING_GUIDES } from "@/lib/guides";
import { canonicalUrl } from "@/lib/seo";
import { normalizeSubjectName, SUBJECT_LANDINGS } from "@/lib/subject-landings";
import {
  CITY_LANDINGS,
  createCityLandingConfig,
  getCityLandingConfigForName,
  normalizeCityName,
  slugifyCityName,
  type CityLandingConfig,
} from "@/lib/city-landings";

const MIN_INSTRUCTORS_TO_INDEX = 3;
const MIN_OPEN_REQUIREMENTS_TO_INDEX = 3;

function getIndexableLocationRoutes(
  instructors: Awaited<ReturnType<typeof listTutors>>
): string[] {
  const cityGroups = new Map<string, { city: CityLandingConfig; instructorIds: Set<string> }>();
  for (const city of CITY_LANDINGS) {
    cityGroups.set(city.slug, { city, instructorIds: new Set() });
  }

  for (const instructor of instructors) {
    const cityName = instructor.city.trim();
    const normalizedCityName = normalizeCityName(cityName);
    if (!cityName || normalizedCityName === "online" || normalizedCityName.startsWith("online ")) continue;
    const configuredCity = getCityLandingConfigForName(cityName);
    const city = configuredCity ??
      createCityLandingConfig(slugifyCityName(cityName), cityName, instructor.state ?? undefined);
    if (!city.slug) continue;
    const group = cityGroups.get(city.slug) ?? { city, instructorIds: new Set<string>() };
    group.instructorIds.add(instructor.id);
    cityGroups.set(city.slug, group);
  }

  const indexableCityGroups = Array.from(cityGroups.values()).filter(
    ({ instructorIds }) => instructorIds.size >= MIN_INSTRUCTORS_TO_INDEX
  );
  const subjectGroups = new Map<string, { citySlug: string; subjectSlug: string; instructorIds: Set<string> }>();
  for (const { city, instructorIds } of indexableCityGroups) {
    for (const landing of SUBJECT_LANDINGS) {
      const matchingInstructors = instructors.filter((instructor) => {
        if (!instructorIds.has(instructor.id)) return false;
        const subjects = new Set(instructor.subjects.map(normalizeSubjectName));
        return landing.subjectNames.some((subject) => subjects.has(normalizeSubjectName(subject)));
      });
      if (matchingInstructors.length < MIN_INSTRUCTORS_TO_INDEX) continue;
      subjectGroups.set(`${landing.skillSlug}:${city.slug}`, {
        citySlug: city.slug,
        subjectSlug: landing.skillSlug,
        instructorIds: new Set(matchingInstructors.map((instructor) => instructor.id)),
      });
    }
  }

  return Array.from(new Set([
    ...indexableCityGroups.map(({ city }) => canonicalUrl(`/tutors/${city.slug}`)),
    ...Array.from(subjectGroups.values()).map(({ citySlug, subjectSlug }) =>
      canonicalUrl(`/tutors/${subjectSlug}/${citySlug}`)
    ),
  ]));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [catalog, instructors] = await Promise.all([getLearningCatalog(), listTutors()]);
  const skillEntries = await Promise.all(
    SUBJECT_LANDINGS.map(async (landing) => {
      const skill = catalog.categories
        .find((category) => category.slug === landing.categorySlug)
        ?.skills.find((item) => item.slug === landing.skillSlug);
      const subjectNames = Array.from(
        new Set([...landing.subjectNames, ...(skill ? [skill.name] : [])])
      );
      const [matchingInstructors, requests] = await Promise.all([
        listTutorsForSubject(subjectNames, skill?.id),
        listStudentRequestPage({ skillNames: subjectNames }, null, 1, 1),
      ]);
      if (
        matchingInstructors.length < MIN_INSTRUCTORS_TO_INDEX ||
        requests.total < MIN_OPEN_REQUIREMENTS_TO_INDEX
      ) {
        return null;
      }
      return {
        url: canonicalUrl(`/learn/${landing.categorySlug}/${landing.skillSlug}`),
        categorySlug: landing.categorySlug,
        changeFrequency: "weekly" as const,
        priority: 0.75,
      };
    })
  );
  const indexableCategorySlugs = new Set(
    skillEntries.filter((entry) => entry !== null).map((entry) => entry.categorySlug)
  );
  const categoryEntries = catalog.categories.filter((category) => indexableCategorySlugs.has(category.slug)).map((category) => ({
    url: canonicalUrl(`/learn/${category.slug}`),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  const profileEntries = instructors.map((instructor) => ({
    url: canonicalUrl(`/tutors/${instructor.slug}`),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  const locationEntries = getIndexableLocationRoutes(instructors).map((url) => ({
    url,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }));
  const guideEntries = LEARNING_GUIDES.map((guide) => ({
    url: canonicalUrl(`/guides/${guide.slug}`),
    lastModified: new Date(guide.updatedAt),
    changeFrequency: "monthly" as const,
    priority: 0.55,
  }));

  return [
    {
      url: canonicalUrl("/"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: canonicalUrl("/tutors"),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: canonicalUrl("/post-requirement"),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: canonicalUrl("/guides"),
      changeFrequency: "monthly",
      priority: 0.65,
    },
    ...categoryEntries,
    ...skillEntries
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .map((entry) => ({
        url: entry.url,
        changeFrequency: entry.changeFrequency,
        priority: entry.priority,
      })),
    ...locationEntries,
    ...profileEntries,
    ...guideEntries,
  ];
}
