import React from "react";
import { getActiveUser, getLearningCatalog, listFeaturedTutors, listStudentRequestPage } from "@/lib/db";
import { MarketplaceHome } from "@/components/MarketplaceHome";

export const metadata = {
  title: "Find Instructors, Learn Skills, and Connect Across India",
  description:
    "Explore instructor profiles, compare online and in-person tutoring, and browse learning requests by skill, location, teaching format, and budget on ChalkUp.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Find Instructors and Learning Opportunities Across India",
    description:
      "Compare educator profiles and browse current learner requirements by skill, location, rate, and teaching format on ChalkUp.",
    url: "https://chalkup.online/",
  },
};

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
