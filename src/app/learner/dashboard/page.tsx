import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getActiveUser, getLearnerDashboardData, listNotifications, listSavedInstructors } from "@/lib/db";
import { LearnerDashboard } from "@/components/LearnerDashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Learner Dashboard",
  robots: { index: false, follow: false },
};

export default async function LearnerDashboardPage() {
  const user = await getActiveUser();
  if (!user) redirect("/auth/sign-in?next=/learner/dashboard");
  if (user.role !== "student") redirect("/instructor/dashboard");
  if (user.account_status === "suspended") redirect("/auth/sign-in?error=suspended");

  const [requirements, savedInstructors, notifications] = await Promise.all([
    getLearnerDashboardData(user.id),
    listSavedInstructors(user.id),
    listNotifications(user.id),
  ]);
  return <LearnerDashboard requirements={requirements} savedInstructors={savedInstructors} notifications={notifications} />;
}
