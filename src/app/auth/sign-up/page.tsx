import React from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getActiveUser, getBackendMode } from "@/lib/db";

export const metadata = {
  title: "Create an Account",
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const nextPath =
    next?.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (getBackendMode() === "supabase" && (await getActiveUser())) {
    redirect(nextPath);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <AuthForm mode="sign-up" nextPath={nextPath} />
    </div>
  );
}
