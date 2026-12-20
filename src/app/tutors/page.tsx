import React from "react";
import type { Metadata } from "next";
import { listTutorPage } from "@/lib/db";
import { TutorDirectory } from "@/components/TutorDirectory";
import { createSeoMetadata } from "@/lib/seo";

export const metadata: Metadata = createSeoMetadata({
  title: "Find Online and Local Tutors by Subject",
  description:
    "Compare tutor profiles, subjects, teaching formats, locations, hourly rates, and reviews. Find an online or in-person tutor in India on Chalkup.",
  path: "/tutors",
  openGraphTitle: "Browse Tutors by Subject and Location",
  openGraphDescription:
    "Explore tutor profiles, subjects, hourly fees, teaching formats, and locations across India.",
});

export const dynamic = "force-dynamic";

type TutorsSearchParams = {
  q?: string | string[];
  subject?: string | string[];
  city?: string | string[];
  mode?: string | string[];
};

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function TutorsPage({
  searchParams,
}: {
  searchParams: Promise<TutorsSearchParams>;
}) {
  const params = await searchParams;
  const initialQuery = firstParam(params.q).slice(0, 100);
  const initialSubject = firstParam(params.subject).slice(0, 80);
  const initialCity = firstParam(params.city).slice(0, 80);
  const requestedMode = firstParam(params.mode);
  const initialMode =
    requestedMode === "Online" || requestedMode === "In-Person" ? requestedMode : "All";
  const initialPage = await listTutorPage({
    query: initialQuery,
    subject: initialSubject,
    city: initialCity,
    mode: initialMode,
  });
  return (
    <TutorDirectory
      initialPage={initialPage}
      initialQuery={initialQuery}
      initialSubject={initialSubject}
      initialCity={initialCity}
      initialMode={initialMode}
    />
  );
}
