import React from "react";
import { getActiveUser, getLearningCatalog, listFeaturedTutors, listStudentRequestPage } from "@/lib/db";
import { MarketplaceHome } from "@/components/MarketplaceHome";
import { createSeoMetadata, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo";

export const metadata = createSeoMetadata({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
});

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getActiveUser();
  const [requestPage, catalog, instructors] = await Promise.all([
    listStudentRequestPage({}, user?.id),
    getLearningCatalog(),
    listFeaturedTutors(),
  ]);

  return <MarketplaceHome initialPage={requestPage} catalog={catalog} instructors={instructors} />;
}
