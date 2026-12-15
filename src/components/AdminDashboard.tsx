"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminDashboardData, LearningCategory } from "@/lib/types";

export function AdminDashboard({
  data,
  categories,
}: {
  data: AdminDashboardData;
  categories: LearningCategory[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function action(payload: Record<string, unknown>) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Action failed.");
      setMessage("Change saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitCategoryPrice(formData: FormData) {
    await action({
      action: "category-price",
      categoryId: formData.get("categoryId"),
      unlockCost: formData.get("unlockCost"),
    });
  }

  async function submitFeatured(formData: FormData) {
    await action({
      action: "featured",
      instructorProfileId: formData.get("instructorProfileId"),
      featured: formData.get("featured") === "true",
    });
  }

  async function submitAccount(formData: FormData) {
    await action({
      action: "account",
      userId: formData.get("userId"),
      suspended: formData.get("suspended") === "true",
      reason: formData.get("reason"),
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header>
        <p className="text-sm font-semibold text-[#0F8014]">Restricted administration</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Marketplace operations</h1>
        <p className="mt-2 text-sm text-[#475569]">Moderate reviews and credentials, resolve lead reports, and manage marketplace controls.</p>
      </header>
      {message && <p role="status" className="mt-4 rounded-md border border-[#E5E7EB] bg-white p-3 text-sm">{message}</p>}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Metric label="Accounts" value={data.total_accounts} />
        <Metric label="Suspended accounts" value={data.suspended_accounts} />
        <Metric label="Open requirements" value={data.open_requirements} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-bold">Reviews awaiting moderation ({data.pending_reviews.length})</h2>
          <div className="mt-3 space-y-3">
            {data.pending_reviews.length === 0 && <Empty>No pending reviews.</Empty>}
            {data.pending_reviews.map((review) => <article key={review.id} className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="font-semibold">{review.tutor_name} · {review.rating}/5</p><p className="mt-1 text-xs text-[#64748B]">{review.reviewer_name} · {review.reviewer_context}</p><p className="mt-3 text-sm">{review.comment}</p><div className="mt-3 flex gap-2"><ActionButton disabled={busy} onClick={() => action({ action: "review", id: review.id, decision: "approved" })}>Approve</ActionButton><ActionButton disabled={busy} onClick={() => action({ action: "review", id: review.id, decision: "rejected" })}>Reject</ActionButton></div></article>)}
          </div>
        </section>
        <section>
          <h2 className="text-xl font-bold">Verifications awaiting review ({data.pending_verifications.length})</h2>
          <div className="mt-3 space-y-3">
            {data.pending_verifications.length === 0 && <Empty>No pending verifications.</Empty>}
            {data.pending_verifications.map((verification) => <article key={verification.id} className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="font-semibold">{verification.instructor_name}</p><p className="mt-1 text-sm capitalize text-[#475569]">{verification.verification_type} · {verification.evidence_path ? "Evidence supplied" : "No evidence attached"}</p><div className="mt-3 flex gap-2"><ActionButton disabled={busy} onClick={() => action({ action: "verification", id: verification.id, decision: "verified" })}>Verify</ActionButton><ActionButton disabled={busy} onClick={() => action({ action: "verification", id: verification.id, decision: "rejected" })}>Reject</ActionButton></div></article>)}
          </div>
        </section>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Lead reports ({data.pending_reports.length})</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {data.pending_reports.length === 0 && <Empty>No pending lead reports.</Empty>}
          {data.pending_reports.map((report) => <article key={report.id} className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="font-semibold">{report.headline}</p><p className="mt-1 text-sm text-[#475569]">Reason: {report.reason}</p>{report.details && <p className="mt-2 text-sm">{report.details}</p>}<div className="mt-3 flex gap-2"><ActionButton disabled={busy} onClick={() => action({ action: "report", id: report.id, decision: "reviewed" })}>Mark reviewed</ActionButton><ActionButton disabled={busy} onClick={() => action({ action: "report", id: report.id, decision: "dismissed" })}>Dismiss</ActionButton></div></article>)}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Marketplace controls</h2>
        <div className="mt-3 grid gap-4 lg:grid-cols-3">
          <form action={submitCategoryPrice} className="space-y-3 rounded-lg border border-[#E5E7EB] bg-white p-4">
            <h3 className="font-semibold">Category lead price</h3>
            <label className="block text-sm">Category<select required name="categoryId" className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2">{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <label className="block text-sm">Unlock cost in credits<input required type="number" step="0.1" min="0.1" name="unlockCost" className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2" /></label>
            <button disabled={busy || categories.length === 0} className="rounded-md bg-[#191D1F] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Save price</button>
          </form>
          <form action={submitFeatured} className="space-y-3 rounded-lg border border-[#E5E7EB] bg-white p-4">
            <h3 className="font-semibold">Featured instructor</h3>
            <label className="block text-sm">Instructor profile ID<input required name="instructorProfileId" className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2" /></label>
            <label className="block text-sm">Action<select name="featured" className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2"><option value="true">Feature</option><option value="false">Remove feature</option></select></label>
            <button disabled={busy} className="rounded-md bg-[#191D1F] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Update feature</button>
          </form>
          <form action={submitAccount} className="space-y-3 rounded-lg border border-[#E5E7EB] bg-white p-4">
            <h3 className="font-semibold">Account status</h3>
            <label className="block text-sm">User ID<input required name="userId" className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2" /></label>
            <label className="block text-sm">Action<select name="suspended" className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2"><option value="true">Suspend account</option><option value="false">Restore account</option></select></label>
            <label className="block text-sm">Suspension reason<input name="reason" maxLength={500} className="mt-1 w-full rounded-md border border-[#E5E7EB] px-3 py-2" /></label>
            <button disabled={busy} className="rounded-md bg-[#191D1F] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Update account</button>
          </form>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-sm text-[#475569]">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-slate-300 bg-white p-5 text-sm text-[#64748B]">{children}</p>;
}

function ActionButton({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled: boolean;
  onClick: () => void;
}) {
  return <button type="button" disabled={disabled} onClick={onClick} className="rounded-md border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold hover:bg-[#FAF9F6] disabled:opacity-50">{children}</button>;
}
