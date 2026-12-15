import type { MetadataRoute } from "next";
import { getLearningCatalog, listStudentRequestPage, listTutors } from "@/lib/db";
import { LEARNING_GUIDES } from "@/lib/guides";

const BASE_URL = "https://chalkup.online";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [catalog, instructors] = await Promise.all([getLearningCatalog(), listTutors()]);
  const skillEntries = await Promise.all(
    catalog.categories.flatMap((category) =>
      category.skills.map(async (skill) => {
        const [matchingInstructors, requests] = await Promise.all([
          listTutors({ subject: skill.name }),
          listStudentRequestPage({ skillNames: [skill.name] }, null, 1, 1),
        ]);
        if (matchingInstructors.length < 3 || requests.total < 3) return null;
        return {
          url: `${BASE_URL}/learn/${category.slug}/${skill.slug}`,
          categorySlug: category.slug,
          changeFrequency: "weekly" as const,
          priority: 0.75,
        };
      })
    )
  );
  const indexableCategorySlugs = new Set(
    skillEntries.filter((entry) => entry !== null).map((entry) => entry.categorySlug)
  );
  const categoryEntries = catalog.categories.filter((category) => indexableCategorySlugs.has(category.slug)).map((category) => ({
    url: `${BASE_URL}/learn/${category.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));
  const profileEntries = instructors.map((instructor) => ({
    url: `${BASE_URL}/tutors/${instructor.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  const guideEntries = LEARNING_GUIDES.map((guide) => ({
    url: `${BASE_URL}/guides/${guide.slug}`,
    lastModified: new Date(guide.updatedAt),
    changeFrequency: "monthly" as const,
    priority: 0.55,
  }));

  return [
    {
      url: BASE_URL,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/tutors`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/post-requirement`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/guides`,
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
    ...profileEntries,
    ...guideEntries,
  ];
}
