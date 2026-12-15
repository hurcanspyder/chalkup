import React from "react";
import type { Metadata } from "next";
import { PostRequirementForm } from "@/components/PostRequirementForm";
import { getLearningCatalog } from "@/lib/db";

export const metadata: Metadata = {
  title: "Post a Learning Requirement",
  description:
    "Looking for an instructor, tutor, coach, or mentor? Share the skill, schedule, location, contact preferences, and budget for your learning requirement.",
  alternates: { canonical: "/post-requirement" },
  openGraph: {
    title: "Post a Learning Requirement on ChalkUp",
    description:
      "Share the skill you want to learn, your schedule, and budget to connect with instructors.",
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
          Share What You Want to Learn
        </span>
        <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-[#191D1F] tracking-tight">
          Post a Learning Requirement
        </h1>
        <p className="mt-1.5 text-base text-[#475569]">
          Tell instructors what you want to learn, your preferred schedule, and your budget.
          Suitable instructors can respond directly.
        </p>
      </div>

      <PostRequirementForm catalog={catalog} />
    </div>
  );
}
