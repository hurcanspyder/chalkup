import { redirect } from "next/navigation";
import { getActiveUser } from "@/lib/db";

export const metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const user = await getActiveUser();
  if (!user) redirect("/auth/sign-in?next=/dashboard");
  redirect(user.role === "student" ? "/learner/dashboard" : "/instructor/dashboard");
}
