import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getLearningCatalog,
  listStudentRequestPage,
  listTutorsForSubject,
} from "@/lib/db";
import {
  createCatalogSubjectLanding,
  getRelatedSubjectLandings,
  getSubjectLandingConfig,
  type SubjectLandingConfig,
} from "@/lib/subject-landings";
import { createSeoMetadata } from "@/lib/seo";
import { SubjectLandingPage } from "@/components/SubjectLandingPage";

export const dynamic = "force-dynamic";

const MIN_INSTRUCTORS_TO_INDEX = 3;
const MIN_OPEN_REQUIREMENTS_TO_INDEX = 3;

type SubjectLandingData = {
  landing: SubjectLandingConfig;
  categoryName: string;
  instructors: Awaited<ReturnType<typeof listTutorsForSubject>>;
  instructorCount: number;
  openRequirementCount: number;
  indexable: boolean;
  relatedLandings: SubjectLandingConfig[];
};

const getLandingData = cache(
  async (categorySlug: string, skillSlug: string): Promise<SubjectLandingData | null> => {
    const catalog = await getLearningCatalog();
    const category = catalog.categories.find((item) => item.slug === categorySlug);
    const skill = category?.skills.find((item) => item.slug === skillSlug);
    const curatedLanding = getSubjectLandingConfig(categorySlug, skillSlug);

    let landing: SubjectLandingConfig;
    let categoryName: string;
    if (curatedLanding) {
      landing = curatedLanding;
      categoryName = category?.name ?? curatedLanding.categoryName;
    } else {
      if (!category || !skill) return null;
      landing = createCatalogSubjectLanding(category, skill);
      categoryName = category.name;
    }

    const subjectNames = Array.from(
      new Set([...landing.subjectNames, ...(skill ? [skill.name] : [])])
    );
    const [matchingInstructors, requests] = await Promise.all([
      listTutorsForSubject(subjectNames, skill?.id),
      listStudentRequestPage({ skillNames: subjectNames }, null, 1, 1),
    ]);
    const instructorCount = matchingInstructors.length;
    const openRequirementCount = requests.total;
    const indexable =
      landing.curated &&
      instructorCount >= MIN_INSTRUCTORS_TO_INDEX &&
      openRequirementCount >= MIN_OPEN_REQUIREMENTS_TO_INDEX;

    return {
      landing,
      categoryName,
      instructors: matchingInstructors,
      instructorCount,
      openRequirementCount,
      indexable,
      relatedLandings: getRelatedSubjectLandings(landing),
    };
  }
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; skill: string }>;
}): Promise<Metadata> {
  const { category, skill } = await params;
  const data = await getLandingData(category, skill);
  if (!data) {
    return {
      title: "Subject page unavailable",
      robots: { index: false, follow: false },
    };
  }
  if (!data.indexable) {
    return {
      title: data.landing.title,
      description: data.landing.description,
      robots: { index: false, follow: true },
    };
  }

  return createSeoMetadata({
    title: data.landing.title,
    description: data.landing.description,
    path: `/learn/${data.landing.categorySlug}/${data.landing.skillSlug}`,
  });
}

export default async function SubjectLandingRoute({
  params,
}: {
  params: Promise<{ category: string; skill: string }>;
}) {
  const { category, skill } = await params;
  const data = await getLandingData(category, skill);
  if (!data) notFound();

  return (
    <SubjectLandingPage
      landing={data.landing}
      categoryName={data.categoryName}
      instructors={data.instructors}
      instructorCount={data.instructorCount}
      openRequirementCount={data.openRequirementCount}
      relatedLandings={data.relatedLandings}
    />
  );
}
