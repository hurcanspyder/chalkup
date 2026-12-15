import React from "react";
import type { Metadata } from "next";
import { listTutorPage } from "@/lib/db";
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

export default async function TutorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; subject?: string }>;
}) {
  const params = await searchParams;
  const initialQuery = params.q?.slice(0, 100) ?? "";
  const initialSubject = params.subject?.slice(0, 80) ?? "";
  const initialPage = await listTutorPage({
    query: initialQuery,
    subject: initialSubject,
  });
  return <TutorDirectory initialPage={initialPage} initialQuery={initialQuery} initialSubject={initialSubject} />;
}
