import React, { Suspense } from "react";
import {
  getActiveUser,
  getCachedLearningCatalog,
  listFeaturedTutors,
  listStudentRequestPage,
} from "@/lib/db";
import {
  FeaturedInstructorsList,
  MarketplaceHome,
} from "@/components/MarketplaceHome";
import { ListingSkeleton } from "@/components/ListingSkeleton";
import { StudentJobBoard } from "@/components/StudentJobBoard";
import type { LearningCatalog } from "@/lib/types";
import { createSeoMetadata, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo";

export const metadata = createSeoMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
});

export const dynamic = "force-dynamic";

async function FeaturedInstructorsSection() {
  const instructors = await listFeaturedTutors();
  return <FeaturedInstructorsList instructors={instructors} />;
}

async function StudentJobBoardSection({
  catalog,
}: {
  catalog: LearningCatalog;
}) {
  const user = await getActiveUser();
  const requestPage = await listStudentRequestPage({}, user?.id);
  return <StudentJobBoard initialPage={requestPage} catalog={catalog} />;
}

export default async function HomePage() {
  const catalog = await getCachedLearningCatalog();

  return (
    <MarketplaceHome
      catalog={catalog}
      featuredInstructorsSlot={
        <Suspense fallback={<ListingSkeleton variant="tutor" count={3} />}>
          <FeaturedInstructorsSection />
        </Suspense>
      }
      jobBoardSlot={
        <Suspense
          fallback={
            <div id="requirements" className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
              <ListingSkeleton variant="request" count={4} />
            </div>
          }
        >
          <StudentJobBoardSection catalog={catalog} />
        </Suspense>
      }
    />
  );
}
