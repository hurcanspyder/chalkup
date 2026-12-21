"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  MapPin,
  Search,
  Star,
} from "lucide-react";
import { formatInstructorRate } from "@/lib/pricing";
import type { PublicTutorPage, PublicTutorProfile } from "@/lib/types";
import { Avatar } from "./Avatar";
import { ListingSkeleton } from "./ListingSkeleton";
import { VerificationBadges } from "./VerificationBadges";

export function TutorDirectory({
  initialPage,
  initialQuery = "",
  initialSubject = "",
  initialCity = "",
  initialMode = "All",
}: {
  initialPage: PublicTutorPage;
  initialQuery?: string;
  initialSubject?: string;
  initialCity?: string;
  initialMode?: string;
}) {
  const [tutors, setTutors] = useState<PublicTutorProfile[]>(initialPage.tutors);
  const [total, setTotal] = useState(initialPage.total);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [subject, setSubject] = useState(initialSubject || "All");
  const [mode, setMode] = useState(initialMode);
  const [maxFee, setMaxFee] = useState("all");
  const [city, setCity] = useState(initialCity);
  const skipInitialFetch = useRef(true);

  useEffect(() => {
    if (skipInitialFetch.current) {
      skipInitialFetch.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(initialPage.page_size) });
      if (query.trim()) params.set("q", query.trim());
      if (subject !== "All") params.set("subject", subject);
      if (mode !== "All") params.set("mode", mode);
      if (city.trim()) params.set("city", city.trim());
      if (maxFee === "under-600") params.set("maxFee", "599");
      if (maxFee === "600-800") {
        params.set("minFee", "600");
        params.set("maxFee", "800");
      }
      if (maxFee === "above-800") params.set("minFee", "801");
      setLoading(true);
      setLoadError(null);
      try {
        const response = await fetch(`/api/tutors?${params.toString()}`, {
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Could not load instructors.");
        setTutors(result.tutors);
        setTotal(result.total);
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadError(error instanceof Error ? error.message : "Could not load instructors.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, query ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [city, initialPage.page_size, maxFee, mode, page, query, subject]);

  const allSubjects = useMemo(() => {
    const set = new Set<string>();
    [...initialPage.tutors, ...tutors].forEach((t) => t.subjects.forEach((s) => set.add(s)));
    if (initialSubject) set.add(initialSubject);
    return ["All", ...Array.from(set).sort()];
  }, [initialPage.tutors, initialSubject, tutors]);

  const filteredTutors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tutors.filter((t) => {
      if (subject !== "All" && !t.subjects.includes(subject)) return false;
      if (mode === "Online" && t.teaching_mode !== "Online" && t.teaching_mode !== "Both") {
        return false;
      }
      if (mode === "In-Person" && t.teaching_mode !== "In-Person" && t.teaching_mode !== "Both") {
        return false;
      }
      if (maxFee === "under-600" && t.hourly_fee >= 600) return false;
      if (maxFee === "600-800" && (t.hourly_fee < 600 || t.hourly_fee > 800)) return false;
      if (maxFee === "above-800" && t.hourly_fee <= 800) return false;

      if (q) {
        const hay = [t.full_name, t.headline, t.bio, t.city, t.education, t.subjects.join(" ")]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tutors, query, subject, mode, maxFee]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#191D1F] tracking-tight">
            Find an Instructor by Skill and Location
          </h1>
          <p className="mt-1.5 text-base text-[#475569]">
            Explore online and in-person instructor profiles. Compare skills, locations,
            teaching details, rates, and reviews.
          </p>
        </div>
        <Link
          href="/tutor/profile"
          className="inline-flex items-center justify-center rounded-[6px] border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
        >
          Create / Edit Your Instructor Profile
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-6 rounded-[8px] border border-[#E5E7EB] bg-white p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-4 relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setPage(1); setQuery(e.target.value); }}
            placeholder="Search by instructor name, qualification, city, or skill..."
            className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={subject}
            onChange={(e) => { setPage(1); setSubject(e.target.value); }}
            aria-label="Filter instructors by skill or subject"
            className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          >
            {allSubjects.map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All Skills" : s}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={mode}
            onChange={(e) => { setPage(1); setMode(e.target.value); }}
            aria-label="Filter instructors by teaching mode"
            className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          >
            <option value="All">All Modes</option>
            <option value="Online">Online</option>
            <option value="In-Person">In-Person</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <input
            type="text"
            value={city}
            onChange={(e) => { setPage(1); setCity(e.target.value); }}
            placeholder="City"
            aria-label="Filter instructors by city"
            className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={maxFee}
            onChange={(e) => { setPage(1); setMaxFee(e.target.value); }}
            aria-label="Filter instructors by rate"
            className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          >
            <option value="all">Any Fee</option>
            <option value="under-600">Under ₹600 per rate</option>
            <option value="600-800">₹600 – ₹800 per rate</option>
            <option value="above-800">Above ₹800 per rate</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {loadError && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{loadError}</p>}
      <p className="mt-5 text-sm text-[#475569]">
        {loading
          ? "Updating instructor results…"
          : `Showing ${filteredTutors.length} of ${total} instructors`}
      </p>
      {loading ? (
        <ListingSkeleton variant="tutor" />
      ) : filteredTutors.length === 0 ? (
        <div className="mt-6 rounded-[8px] border border-[#E5E7EB] bg-white p-10 text-center">
          <p className="text-base font-semibold text-[#191D1F]">
          No instructors match these filters.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTutors.map((tutor) => (
            <article
              key={tutor.id}
              className="flex flex-col justify-between rounded-[8px] border border-[#E5E7EB] bg-white p-5 hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={tutor.full_name}
                      src={tutor.avatar_url}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-base font-bold text-[#191D1F] truncate">
                          {tutor.full_name}
                        </h2>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[#475569]">
                        {tutor.reviews_count > 0 ? (
                          <>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#191D1F]">
                              <Star className="h-3.5 w-3.5 fill-[#0F8014] text-[#0F8014]" />
                              {tutor.rating.toFixed(1)}
                            </span>
                            <span>({tutor.reviews_count} reviews)</span>
                          </>
                        ) : (
                          <span>No reviews yet</span>
                        )}
                        {total > initialPage.page_size && (
                          <nav className="mt-6 flex items-center justify-between" aria-label="Instructor pagination">
                            <p className="text-sm text-[#475569]">Page {page} of {Math.ceil(total / initialPage.page_size)}</p>
                            <div className="flex gap-2">
                              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50">Previous</button>
                              <button type="button" disabled={page >= Math.ceil(total / initialPage.page_size) || loading} onClick={() => setPage((current) => current + 1)} className="rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50">Next</button>
                            </div>
                          </nav>
                        )}
                      </div>
                      <VerificationBadges verifications={tutor.verification_statuses} />
                    </div>
                  </div>

                  <span className="shrink-0 rounded-[6px] border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#0F8014] tabular-nums">
                    {formatInstructorRate(
                      tutor.hourly_fee,
                      tutor.pricing_unit,
                      tutor.session_duration_minutes
                    )}
                  </span>
                </div>

                <p className="mt-3.5 text-sm font-semibold text-[#191D1F] leading-snug">
                  {tutor.headline}
                </p>
                <p className="mt-1.5 text-sm text-[#475569] line-clamp-2 leading-relaxed">
                  {tutor.bio}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {tutor.subjects.map((subj) => (
                    <span
                      key={subj}
                      className="rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#191D1F]"
                    >
                      {subj}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" />
                    {tutor.years_experience} yrs exp
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {tutor.city}
                  </span>
                </div>

                <Link
                  href={`/tutors/${tutor.slug}`}
                  className="rounded-[6px] bg-[#191D1F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F8014] transition-colors"
                >
                  View Profile
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
