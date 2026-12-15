import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { getActiveUser, getAdminDashboardData, getLearningCatalog, isAdminUser, isWorkflowMigrationReady } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Marketplace Administration",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const user = await getActiveUser();
  if (!user) redirect("/auth/sign-in?next=/admin");
  if (!isAdminUser(user)) redirect("/");
  const [catalog, workflowReady] = await Promise.all([getLearningCatalog(), isWorkflowMigrationReady()]);
  if (catalog.status !== "ready" || !workflowReady) {
    return <main className="mx-auto max-w-3xl px-4 py-12"><h1 className="text-2xl font-bold">Admin setup required</h1><p className="mt-2 text-sm text-[#475569]">Apply all marketplace migrations, including 006, before using administration tools.</p></main>;
  }
  const data = await getAdminDashboardData();
  return <AdminDashboard data={data} categories={catalog.categories} />;
}
