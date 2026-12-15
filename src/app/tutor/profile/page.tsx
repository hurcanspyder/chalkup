import React from "react";
import { redirect } from "next/navigation";
import { getActiveUser, getTutorByUserId } from "@/lib/db";
import { TutorProfileForm } from "@/components/TutorProfileForm";

export const metadata = {
  title: "Manage Tutor Profile",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function TutorProfilePage() {
  const user = await getActiveUser();
  if (!user) redirect("/auth/sign-in?next=%2Ftutor%2Fprofile");
  if (user.role !== "tutor") redirect("/");
  const tutor = await getTutorByUserId(user.id);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#191D1F] tracking-tight">
          Tutor Profile & Credit Wallet
        </h1>
        <p className="mt-1.5 text-base text-[#475569]">
          Manage your public educator credentials, hourly fee, and Chalkup credit balance.
        </p>
      </div>

      <TutorProfileForm initialTutor={tutor} />
    </div>
  );
}
