import React from "react";
import type { Metadata } from "next";
import { PostRequirementForm } from "@/components/PostRequirementForm";
import { getLearningCatalog } from "@/lib/db";

export const metadata: Metadata = {
  title: "Post a Tutoring Request",
  description:
    "Looking for a tutor? Post your subject, schedule, location, and budget so educators can respond to your tutoring requirement.",
  alternates: { canonical: "/post-requirement" },
  openGraph: {
    title: "Post a Tutoring Requirement on Chalkup",
    description:
      "Share the subject, schedule, and budget you need help with and connect with tutors.",
    url: "https://chalkup.online/post-requirement",
  },
};

export const dynamic = "force-dynamic";

export default async function PostRequirementPage() {
  const catalog = await getLearningCatalog();

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6">
        <span className="inline-block rounded-[6px] border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-semibold text-[#475569]">
          Post Your Need
        </span>
        <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-[#191D1F] tracking-tight">
          Post a Tutoring Requirement
        </h1>
        <p className="mt-1.5 text-base text-[#475569]">
          Tell educators what you want to learn, your preferred schedule, and your budget.
          Matching tutors will reach out directly.
        </p>
      </div>

      <PostRequirementForm catalog={catalog} />
    </div>
  );
}
