import React from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getActiveUser, getBackendMode } from "@/lib/db";

export const metadata = {
  title: "Sign In",
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const nextPath =
    next?.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (getBackendMode() === "supabase" && (await getActiveUser())) {
    redirect(nextPath);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <AuthForm
        mode="sign-in"
        nextPath={nextPath}
        callbackError={error === "confirmation"}
      />
    </div>
  );
}
