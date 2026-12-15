import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getActiveUser, getInstructorDashboardData } from "@/lib/db";
import { InstructorDashboard } from "@/components/InstructorDashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Instructor Dashboard",
  robots: { index: false, follow: false },
};

export default async function InstructorDashboardPage() {
  const user = await getActiveUser();
  if (!user) redirect("/auth/sign-in?next=/instructor/dashboard");
  if (user.role !== "tutor") redirect("/learner/dashboard");
  if (user.account_status === "suspended") redirect("/auth/sign-in?error=suspended");

  const data = await getInstructorDashboardData(user.id);
  return <InstructorDashboard data={data} />;
}
