"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  LearnerRequirementDashboardEntry,
  MarketplaceNotification,
  SavedInstructorSummary,
} from "@/lib/types";

function currency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function LearnerDashboard({
  requirements,
  savedInstructors,
  notifications,
}: {
  requirements: LearnerRequirementDashboardEntry[];
  savedInstructors: SavedInstructorSummary[];
  notifications: MarketplaceNotification[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function mutate(url: string, method: "PATCH" | "DELETE", body?: object) {
    setError(null);
    setBusy(url);
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "The action could not be completed.");
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The action could not be completed.");
    } finally {
      setBusy(null);
    }
  }

  async function submitReview(requirementId: string, formData: FormData) {
    setError(null);
    setBusy(`review-${requirementId}`);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requirementId,
          rating: Number(formData.get("rating")),
          comment: formData.get("comment"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Review could not be submitted.");
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Review could not be submitted.");
    } finally {
      setBusy(null);
    }
  }

  const responseCount = requirements.reduce((total, item) => total + item.responses.length, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#0F8014]">Learner workspace</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Your learning dashboard</h1>
          <p className="mt-2 text-sm text-[#475569]">Track requirements, compare instructor responses, and manage saved profiles.</p>
        </div>
        <Link href="/post-requirement" className="rounded-md bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]">
          Post a requirement
        </Link>
      </header>

      {error && <p role="alert" className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-sm text-[#475569]">Requirements</p><p className="mt-1 text-2xl font-bold">{requirements.length}</p></div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-sm text-[#475569]">Instructor responses</p><p className="mt-1 text-2xl font-bold">{responseCount}</p></div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-sm text-[#475569]">Saved instructors</p><p className="mt-1 text-2xl font-bold">{savedInstructors.length}</p></div>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Your requirements</h2>
        {requirements.length === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="font-semibold">No learner-owned requirements yet.</p>
            <p className="mt-1 text-sm text-[#475569]">Post a requirement while signed in to see and manage instructor responses here.</p>
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            {requirements.map(({ request, private_contact, contact_preferences, responses }) => (
              <article key={request.id} className="rounded-lg border border-[#E5E7EB] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{request.headline}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${request.status === "open" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{request.status}</span>
                    </div>
                    <p className="mt-1 text-sm text-[#475569]">{request.subjects.join(", ")} · {request.city} · {request.mode}</p>
                    <p className="mt-2 text-sm">{currency(request.budget_amount)} {request.budget_frequency.toLowerCase()}</p>
                  </div>
                  {request.status === "open" && (
                    <button
                      type="button"
                      disabled={busy === `/api/requirements/${request.id}`}
                      onClick={() => mutate(`/api/requirements/${request.id}`, "PATCH")}
                      className="rounded-md border border-[#E5E7EB] px-3 py-2 text-sm font-semibold hover:bg-[#FAF9F6] disabled:opacity-50"
                    >Close requirement</button>
                  )}
                </div>

                {private_contact && (
                  <p className="mt-3 text-xs text-[#475569]">
                    Contact preferences: {contact_preferences.join(", ")} · Contact: {private_contact.phone}, {private_contact.email}
                  </p>
                )}

                <div className="mt-4 border-t border-[#E5E7EB] pt-4">
                  <h4 className="text-sm font-bold">Instructor responses ({responses.length})</h4>
                  {responses.length === 0 ? (
                    <p className="mt-2 text-sm text-[#64748B]">No responses yet. We’ll show them here as instructors reply.</p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {responses.map((response) => (
                        <div key={response.id} className="rounded-md bg-[#FAF9F6] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link href={`/tutors/${response.instructor_slug}`} className="font-semibold text-[#0C6506] hover:underline">{response.instructor_name}</Link>
                            <span className="text-xs capitalize text-[#475569]">{response.status}</span>
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-sm text-[#334155]">{response.message}</p>
                          {response.status === "pending" && request.status === "open" && (
                            <div className="mt-3 flex gap-2">
                              <button type="button" disabled={busy === `/api/responses/${response.id}`} onClick={() => mutate(`/api/responses/${response.id}`, "PATCH", { decision: "accepted" })} className="rounded-md bg-[#0F8014] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0C6506] disabled:opacity-50">Accept instructor</button>
                              <button type="button" disabled={busy === `/api/responses/${response.id}`} onClick={() => mutate(`/api/responses/${response.id}`, "PATCH", { decision: "declined" })} className="rounded-md border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold hover:bg-white disabled:opacity-50">Decline</button>
                            </div>
                          )}
                          {response.status === "accepted" && (
                            <form action={(formData) => submitReview(request.id, formData)} className="mt-3 grid gap-2 sm:grid-cols-[140px_1fr_auto]">
                              <label className="sr-only" htmlFor={`rating-${response.id}`}>Review rating</label>
                              <select id={`rating-${response.id}`} name="rating" defaultValue="5" className="rounded-md border border-[#E5E7EB] px-3 py-2 text-sm">
                                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}
                              </select>
                              <label className="sr-only" htmlFor={`comment-${response.id}`}>Review comment</label>
                              <input id={`comment-${response.id}`} name="comment" maxLength={2000} required placeholder="Share a helpful review" className="rounded-md border border-[#E5E7EB] px-3 py-2 text-sm" />
                              <button type="submit" disabled={busy === `review-${request.id}`} className="rounded-md border border-[#E5E7EB] px-3 py-2 text-sm font-semibold hover:bg-white disabled:opacity-50">Submit review</button>
                            </form>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="mt-9 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-bold">Saved instructors</h2>
          {savedInstructors.length === 0 ? <p className="mt-3 rounded-lg border border-[#E5E7EB] bg-white p-5 text-sm text-[#64748B]">Save instructor profiles to compare them here.</p> : (
            <div className="mt-3 space-y-2">
              {savedInstructors.map((instructor) => (
                <div key={instructor.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-white p-4">
                  <div><Link href={`/tutors/${instructor.slug}`} className="font-semibold hover:text-[#0C6506]">{instructor.full_name}</Link><p className="mt-1 text-xs text-[#64748B]">{instructor.headline} · {instructor.city}</p></div>
                  <button type="button" disabled={busy === `/api/saved-instructors?instructorProfileId=${instructor.id}`} onClick={() => mutate(`/api/saved-instructors?instructorProfileId=${instructor.id}`, "DELETE")} className="text-sm font-semibold text-[#475569] underline">Remove</button>
                </div>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="text-xl font-bold">Notifications</h2>
          {notifications.length === 0 ? <p className="mt-3 rounded-lg border border-[#E5E7EB] bg-white p-5 text-sm text-[#64748B]">You’re all caught up.</p> : (
            <div className="mt-3 space-y-2">
              {notifications.map((notification) => (
                <div key={notification.id} className={`rounded-lg border border-[#E5E7EB] bg-white p-4 ${notification.read_at ? "opacity-70" : ""}`}>
                  <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{notification.title}</p><p className="mt-1 text-sm text-[#475569]">{notification.body}</p></div>{!notification.read_at && <button type="button" disabled={busy === `/api/notifications/${notification.id}`} onClick={() => mutate(`/api/notifications/${notification.id}`, "PATCH")} className="shrink-0 text-xs font-semibold text-[#0C6506] underline">Mark read</button>}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
