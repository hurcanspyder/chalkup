import React from "react";
import type { Metadata } from "next";
import { listTutors } from "@/lib/db";
import { TutorDirectory } from "@/components/TutorDirectory";

export const metadata: Metadata = {
  title: "Find Online and Local Tutors by Subject",
  description:
    "Compare tutor profiles, subjects, teaching formats, locations, hourly rates, and reviews. Find an online or in-person tutor in India on Chalkup.",
  alternates: { canonical: "/tutors" },
  openGraph: {
    title: "Browse Tutors by Subject and Location",
    description:
      "Explore tutor profiles, subjects, hourly fees, teaching formats, and locations across India.",
    url: "https://chalkup.online/tutors",
  },
};

export const dynamic = "force-dynamic";

export default async function TutorsPage() {
  const tutors = await listTutors();
  return <TutorDirectory initialTutors={tutors} />;
}
