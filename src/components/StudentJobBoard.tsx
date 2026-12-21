"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Filter,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import {
  formatBudgetBadge,
  formatCredits,
  formatRelativeTime,
} from "@/lib/pricing";
import type { LearningCatalog, StudentRequestPage, StudentRequestPublic } from "@/lib/types";
import { Avatar } from "./Avatar";
import { ListingSkeleton } from "./ListingSkeleton";

const StudentDetailModal = dynamic(
  () => import("./StudentDetailModal").then((module) => module.StudentDetailModal),
  { ssr: false }
);

export function StudentJobBoard({
  initialPage,
  catalog,
}: {
  initialPage: StudentRequestPage;
  catalog: LearningCatalog;
}) {
  const [requests, setRequests] = useState<StudentRequestPublic[]>(initialPage.requests);
  const [total, setTotal] = useState(initialPage.total);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedCategoryId, setSelectedCategoryId] = useState("All");
  const [selectedMode, setSelectedMode] = useState("All");
  const [selectedCity, setSelectedCity] = useState("All");
  const [budgetRange, setBudgetRange] = useState("all");
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const skipInitialFetch = useRef(true);

  useEffect(() => {
    if (skipInitialFetch.current) {
      skipInitialFetch.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(initialPage.page_size) });
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (selectedMode !== "All") params.set("mode", selectedMode);
      if (selectedCity !== "All") params.set("location", selectedCity);
      if (selectedCategoryId !== "All") {
        const category = catalog.categories.find((item) => item.id === selectedCategoryId);
        category?.skills.forEach((skill) => params.append("skill", skill.name));
      } else if (selectedSubject !== "All") {
        params.set("subject", selectedSubject);
      }
      if (budgetRange === "under-400") {
        params.set("minBudget", "1");
        params.set("maxBudget", "399");
        params.set("budgetFrequency", "Per Hour");
      } else if (budgetRange === "400-800") {
        params.set("minBudget", "400");
        params.set("maxBudget", "800");
        params.set("budgetFrequency", "Per Hour");
      } else if (budgetRange === "monthly-project") {
        params.set("nonHourlyBudget", "true");
      }

      setLoading(true);
      setLoadError(null);
      try {
        const response = await fetch(`/api/requests?${params.toString()}`, {
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Could not load requirements.");
        setRequests(result.requests);
        setTotal(result.total);
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadError(error instanceof Error ? error.message : "Could not load requirements.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, searchQuery ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    budgetRange,
    catalog.categories,
    initialPage.page_size,
    page,
    searchQuery,
    selectedCategoryId,
    selectedCity,
    selectedMode,
    selectedSubject,
  ]);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(requests.map((r) => r.city))).sort();
    return ["All", ...unique];
  }, [requests]);

  const availableSubjects = useMemo(() => {
    if (selectedCategoryId !== "All") {
      return (
        catalog.categories
          .find((category) => category.id === selectedCategoryId)
          ?.skills.map((skill) => skill.name) ?? []
      );
    }

    return Array.from(new Set(requests.flatMap((request) => request.subjects))).sort();
  }, [catalog.categories, requests, selectedCategoryId]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const categorySkills =
      selectedCategoryId === "All"
        ? null
        : new Set(
            catalog.categories
              .find((category) => category.id === selectedCategoryId)
              ?.skills.map((skill) => skill.name.toLowerCase()) ?? []
          );

    return requests.filter((req) => {
      if (
        categorySkills &&
        !req.subjects.some((skill) => categorySkills.has(skill.toLowerCase()))
      ) {
        return false;
      }

      if (selectedSubject !== "All") {
        const matchSubj = req.subjects.some((s) =>
          s.toLowerCase().includes(selectedSubject.toLowerCase())
        );
        if (!matchSubj) return false;
      }

      if (selectedMode === "Online" && req.mode !== "Online" && req.mode !== "Hybrid") {
        return false;
      }
      if (
        selectedMode === "In-Person" &&
        req.mode !== "In-Person" &&
        req.mode !== "Hybrid"
      ) {
        return false;
      }

      if (selectedCity !== "All" && req.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }

      if (budgetRange === "under-400") {
        if (!(req.budget_frequency === "Per Hour" && req.budget_amount < 400)) return false;
      } else if (budgetRange === "400-800") {
        if (
          !(
            req.budget_frequency === "Per Hour" &&
            req.budget_amount >= 400 &&
            req.budget_amount <= 800
          )
        ) {
          return false;
        }
      } else if (budgetRange === "monthly-project") {
        if (req.budget_frequency === "Per Hour") return false;
      }

      if (q) {
        const hay = [
          req.headline,
          req.description,
          req.student_display_name,
          req.city,
          req.subjects.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    catalog.categories,
    requests,
    searchQuery,
    selectedSubject,
    selectedCategoryId,
    selectedMode,
    selectedCity,
    budgetRange,
  ]);

  const activeRequest = useMemo(
    () => requests.find((r) => r.id === activeRequestId) ?? null,
    [requests, activeRequestId]
  );

  function handleContactUnlocked(
    requestId: string,
    contact: { full_name: string; phone: string; email: string }
  ) {
    setRequests((prev) =>
      prev.map((item) =>
        item.id === requestId
          ? { ...item, is_unlocked: true, unlocked_contact: contact }
          : item
      )
    );
  }

  return (
    <div id="requirements" className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      {/* Editorial Hero Banner */}
      <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#475569]">
              <Sparkles className="h-3.5 w-3.5 text-[#0F8014]" />
              Live Student Job Board
            </span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#191D1F] tracking-tight">
              Find tutoring students and open tutor requests across India.
            </h2>
            <p className="mt-2 text-base text-[#475569] leading-relaxed">
              Browse student requests for coding, school subjects, exam preparation, and
              languages. Filter by subject, location, budget, or online and in-person
              teaching, then choose which tutoring leads fit your expertise.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/post-requirement"
              className="inline-flex items-center gap-2 rounded-[6px] bg-[#0F8014] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0C6506] transition-colors"
            >
              Post a Requirement
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/tutors"
              className="inline-flex items-center gap-2 rounded-[6px] border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6] transition-colors"
            >
              Find Instructors
            </Link>
          </div>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section className="mt-6 rounded-[8px] border border-[#E5E7EB] bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setPage(1); setSearchQuery(e.target.value); }}
              placeholder="Search subject, topic, or city (e.g. DSA, Bengaluru)..."
              className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm text-[#191D1F] placeholder:text-[#475569]/70 focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Mode Filter */}
          <div className="md:col-span-2">
            <select
              value={selectedMode}
              onChange={(e) => { setPage(1); setSelectedMode(e.target.value); }}
              aria-label="Filter by mode"
              className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            >
              <option value="All">All Modes</option>
              <option value="Online">Online</option>
              <option value="In-Person">In-Person</option>
            </select>
          </div>

          {/* City / Location Filter */}
          <div className="md:col-span-2">
            <select
              value={selectedCity}
              onChange={(e) => { setPage(1); setSelectedCity(e.target.value); }}
              aria-label="Filter by city"
              className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "All Locations" : c}
                </option>
              ))}
            </select>
          </div>

          {/* Budget Range Filter */}
          <div className="md:col-span-3">
            <select
              value={budgetRange}
              onChange={(e) => { setPage(1); setBudgetRange(e.target.value); }}
              aria-label="Filter by budget range"
              className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            >
              <option value="all">All Budgets</option>
              <option value="under-400">Hourly: Under ₹400 / hr</option>
              <option value="400-800">Hourly: ₹400 – ₹800 / hr</option>
              <option value="monthly-project">Monthly & Fixed Projects</option>
            </select>
          </div>
        </div>

        {catalog.categories.length > 0 && (
          <label className="mt-3.5 block max-w-sm border-t border-[#E5E7EB] pt-3 text-xs font-semibold text-[#475569]">
            Filter by category
            <select
              value={selectedCategoryId}
              onChange={(event) => {
                setPage(1);
                setSelectedCategoryId(event.target.value);
                setSelectedSubject("All");
              }}
              aria-label="Filter requirements by learning category"
              className="mt-1 block w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm font-normal text-[#191D1F] focus:border-[#0F8014] focus:outline-none"
            >
              <option value="All">All categories</option>
              {catalog.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Skill Filters */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 pt-3 border-t border-[#E5E7EB]">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] mr-1">
            <Filter className="h-3.5 w-3.5" />
          Skills:
          </span>
        {["All", ...availableSubjects.slice(0, 12)].map((subject) => {
            const active = selectedSubject === subject;
            return (
              <button
                key={subject}
                type="button"
                onClick={() => { setPage(1); setSelectedSubject(subject); }}
                className={`rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#191D1F] text-white"
                    : "bg-[#FAF9F6] text-[#475569] border border-[#E5E7EB] hover:text-[#191D1F]"
                }`}
              >
                {subject}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results Count */}
      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm font-medium text-[#475569]">
          Showing{" "}
          <span className="font-bold text-[#191D1F] tabular-nums">
            {total}
          </span>{" "}
          {total === 1 ? "student requirement" : "student requirements"}
        </p>
        {(searchQuery ||
          selectedSubject !== "All" ||
          selectedCategoryId !== "All" ||
          selectedMode !== "All" ||
          selectedCity !== "All" ||
          budgetRange !== "all") && (
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSearchQuery("");
              setSelectedSubject("All");
              setSelectedCategoryId("All");
              setSelectedMode("All");
              setSelectedCity("All");
              setBudgetRange("all");
            }}
            className="text-xs font-semibold text-[#0F8014] hover:underline"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Student Requirements Feed */}
      {loadError && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{loadError}</p>}
      {loading ? (
        <ListingSkeleton
          variant="request"
          count={Math.max(1, Math.min(6, requests.length || 6))}
        />
      ) : filteredRequests.length === 0 ? (
        <div className="mt-4 rounded-[8px] border border-[#E5E7EB] bg-white p-10 text-center">
          <p className="text-base font-semibold text-[#191D1F]">
            No student requirements match your filters.
          </p>
          <p className="mt-1 text-sm text-[#475569]">
            Try clearing your subject or location filter to view all open requests.
          </p>
        </div>
      ) : (
        <>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRequests.map((req) => (
            <article
              key={req.id}
              className="flex flex-col justify-between rounded-[8px] border border-[#E5E7EB] bg-white p-5 transition-colors hover:border-slate-300"
            >
              <div>
                {/* Header row: Student + Budget */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={req.student_display_name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#191D1F] truncate">
                        {req.student_display_name}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-[#475569]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {req.city} {req.city !== "Online" ? `• ${req.mode}` : "• Online"}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Budget Badge in Emerald Green */}
                  <span className="shrink-0 rounded-[6px] border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#0F8014] tabular-nums">
                    {formatBudgetBadge(req.budget_amount, req.budget_frequency)}
                  </span>
                </div>

                {/* Headline & Description */}
                <h2 className="mt-3.5 text-base font-bold text-[#191D1F] leading-snug">
                  {req.headline}
                </h2>
                <p className="mt-1.5 text-sm text-[#475569] line-clamp-2 leading-relaxed">
                  {req.description}
                </p>

                {/* Subject Tags */}
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {req.subjects.map((subj) => (
                    <span
                      key={subj}
                      className="rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#191D1F]"
                    >
                      {subj}
                    </span>
                  ))}
                </div>
              </div>

              {/* Card Footer */}
              <div className="mt-4 pt-3.5 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 text-xs text-[#475569]">
                  <span>{formatRelativeTime(req.created_at)}</span>
                  <span>•</span>
                  {req.is_unlocked ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0F8014]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#191D1F] tabular-nums">
                      <Coins className="h-3.5 w-3.5 text-[#0F8014]" />
                      {formatCredits(req.unlock_cost)} Credits to Unlock
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveRequestId(req.id)}
                  className={`rounded-[6px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    req.is_unlocked
                      ? "border border-emerald-200 bg-emerald-50 text-[#0F8014] hover:bg-emerald-100"
                      : "bg-[#0F8014] text-white hover:bg-[#0C6506]"
                  }`}
                >
                  {req.is_unlocked
                    ? "View Unlocked Contact"
                    : "View Details & Unlock Contact"}
                </button>
              </div>
            </article>
          ))}
        </div>
        {total > initialPage.page_size && (
          <nav className="mt-6 flex items-center justify-between" aria-label="Requirements pagination">
            <p className="text-sm text-[#475569]">Page {page} of {Math.ceil(total / initialPage.page_size)}</p>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50">Previous</button>
              <button type="button" disabled={page >= Math.ceil(total / initialPage.page_size) || loading} onClick={() => setPage((current) => current + 1)} className="rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50">Next</button>
            </div>
          </nav>
        )}
        </>
      )}

      <section
        aria-labelledby="marketplace-guide-heading"
        className="mt-10 rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8"
      >
        <h2
          id="marketplace-guide-heading"
          className="text-xl font-bold tracking-tight text-[#191D1F]"
        >
          Tutoring connections made clearer
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569]">
          Chalkup helps tutors discover current student learning requests and helps learners
          explore educator profiles. Browse opportunities for online tutoring or local,
          in-person lessons in subjects such as mathematics, physics, programming, English,
          and exam preparation.
        </p>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <div>
            <h3 className="text-sm font-bold text-[#191D1F]">
              How can tutors find students?
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#475569]">
              Browse open tutoring requests, then filter by subject, city, teaching mode,
              and budget to find relevant opportunities.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#191D1F]">
              Can learners find a tutor?
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#475569]">
              Yes. Explore tutor profiles by subject and location, compare their teaching
              details, and send an inquiry directly.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#191D1F]">
              How are student contacts protected?
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#475569]">
              Contact details are masked on public request cards and are revealed to tutors
              only through the lead-unlock flow.
            </p>
          </div>
        </div>
      </section>

      {activeRequest && (
        <StudentDetailModal
          request={activeRequest}
          onClose={() => setActiveRequestId(null)}
          onUnlocked={handleContactUnlocked}
        />
      )}
    </div>
  );
}
