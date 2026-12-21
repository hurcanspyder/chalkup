"use client";

import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { useWallet } from "./WalletProvider";

export function InstructorProfileActions({
  instructorProfileId,
  slug,
}: {
  instructorProfileId: string;
  slug: string;
}) {
  const { user } = useWallet();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const key = `chalkup-profile-view:${slug}`;
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
    void fetch("/api/profile-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instructorProfileId }),
    });
  }, [instructorProfileId, slug]);

  useEffect(() => {
    if (!user || user.role !== "student") return;
    const controller = new AbortController();
    fetch("/api/saved-instructors", { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Could not check saved instructors.");
        if (!controller.signal.aborted) {
          setSaved(result.instructors.some((instructor: { id: string }) => instructor.id === instructorProfileId));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMessage("Sign in with a learner account to save instructors.");
        }
      });
    return () => controller.abort();
  }, [instructorProfileId, user]);

  if (!user || user.role !== "student") return null;

  async function toggleSaved() {
    const previousSaved = saved;
    const nextSaved = !previousSaved;
    setBusy(true);
    setSaved(nextSaved);
    setMessage(null);
    try {
      const response = await fetch(
        `/api/saved-instructors?instructorProfileId=${encodeURIComponent(instructorProfileId)}`,
        {
          method: previousSaved ? "DELETE" : "POST",
          headers: previousSaved ? undefined : { "Content-Type": "application/json" },
          body: previousSaved ? undefined : JSON.stringify({ instructorProfileId }),
        }
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not update saved instructors.");
      setMessage(previousSaved ? "Removed from saved instructors." : "Instructor saved to your dashboard.");
    } catch (error) {
      setSaved(previousSaved);
      setMessage(error instanceof Error ? error.message : "Could not update saved instructors.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={toggleSaved}
        className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6] disabled:opacity-50"
      >
        <Bookmark className={`h-4 w-4 ${saved ? "fill-[#0F8014] text-[#0F8014]" : ""}`} />
        {saved ? "Saved instructor" : "Save instructor"}
      </button>
      {message && <p role="status" className="mt-2 text-center text-xs text-[#475569]">{message}</p>}
    </div>
  );
}
