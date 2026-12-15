import React from "react";
import { getActiveUser, getLearningCatalog, listStudentRequests } from "@/lib/db";
import { StudentJobBoard } from "@/components/StudentJobBoard";

export const metadata = {
  title: "Find Tutoring Students and Tutor Leads in India",
  description:
    "Browse tutoring requests from students across India. Filter by subject, city, teaching mode, and budget, or find a tutor for online and in-person lessons.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Find Tutoring Students and Tutors Across India",
    description:
      "Explore tutoring requests and tutor profiles by subject, city, and teaching format on Chalkup.",
    url: "https://chalkup.online/",
  },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getActiveUser();
  const [requests, catalog] = await Promise.all([
    listStudentRequests({}, user?.id),
    getLearningCatalog(),
  ]);

  return <StudentJobBoard initialRequests={requests} catalog={catalog} />;
}
