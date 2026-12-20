"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { calculateUnlockCost, formatBudgetBadge } from "@/lib/pricing";
import type {
  BudgetFrequency,
  ContactPreference,
  LearningCatalog,
  RequestMode,
} from "@/lib/types";
import {
  formatIndianLocation,
  getIndianStateForCity,
} from "@/lib/india-locations";
import { LearningSkillPicker } from "./LearningSkillPicker";
import { IndiaLocationPicker } from "./IndiaLocationPicker";

export function PostRequirementForm({
  catalog,
}: {
  catalog: LearningCatalog;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [contactPreferences, setContactPreferences] = useState<ContactPreference[]>([
    "phone",
    "email",
  ]);
  const [mode, setMode] = useState<RequestMode>("Online");
  const [city, setCity] = useState("Bengaluru");
  const [state, setState] = useState(getIndianStateForCity("Bengaluru") ?? "");
  const [subjectInput, setSubjectInput] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("500");
  const [budgetFrequency, setBudgetFrequency] =
    useState<BudgetFrequency>("Per Hour");
  const [preferredTimings, setPreferredTimings] = useState(
    "Weekdays after 6:00 PM IST"
  );
  const [level, setLevel] = useState("Undergraduate");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [publishedHeadline, setPublishedHeadline] = useState<string | null>(null);

  const parsedBudget = Number(budgetAmount);
  const estimatedUnlockCost = useMemo(() => {
    if (!Number.isFinite(parsedBudget) || parsedBudget <= 0) return 60;
    return calculateUnlockCost(parsedBudget, budgetFrequency);
  }, [parsedBudget, budgetFrequency]);

  function addSubject(tag: string) {
    const clean = tag.trim();
    if (!clean) return;
    if (!subjects.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSubjects((prev) => [...prev, clean]);
    }
    setSubjectInput("");
  }

  function removeSubject(tag: string) {
    setSubjects((prev) => prev.filter((s) => s !== tag));
    const removedSkillIds = new Set(
      catalog.categories
        .flatMap((category) => category.skills)
        .filter((skill) => skill.name.toLowerCase() === tag.toLowerCase())
        .map((skill) => skill.id)
    );
    setSkillIds((prev) => prev.filter((id) => !removedSkillIds.has(id)));
  }

  function addCatalogSkill(skill: { id: string; name: string }) {
    addSubject(skill.name);
    setSkillIds((prev) =>
      prev.includes(skill.id) ? prev : [...prev, skill.id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (subjects.length === 0) {
      setErrorMsg("Please add at least one skill or subject.");
      return;
    }
    if (contactPreferences.length === 0) {
      setErrorMsg("Choose at least one way for instructors to contact you.");
      return;
    }
    const requestCity =
      mode === "Online" ? "Online" : formatIndianLocation(city, state);
    if (mode !== "Online" && !requestCity) {
      setErrorMsg("Choose a city and state from the location lists.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          contactPreferences,
          city: requestCity,
          mode,
          subjects,
          headline,
          description,
          budgetAmount: Number(budgetAmount),
          budgetFrequency,
          preferredTimings,
          level,
          ...(catalog.status === "ready" ? { skillIds } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to publish requirement");
      }
      setPublishedHeadline(data.request?.headline || headline);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (publishedHeadline) {
    return (
      <div className="rounded-[8px] border border-emerald-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#0F8014]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-[#191D1F]">
          Your learning requirement is now live!
        </h2>
        <p className="mt-2 text-sm text-[#475569] max-w-md mx-auto">
          “{publishedHeadline}” has been posted to ChalkUp. Your contact details stay
          private until an instructor unlocks the lead.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-[6px] bg-[#0F8014] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C6506]"
          >
            View on Live Job Board
          </Link>
          <button
            type="button"
            onClick={() => {
              setPublishedHeadline(null);
              setHeadline("");
              setDescription("");
            }}
            className="rounded-[6px] border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
          >
            Post Another Requirement
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8 space-y-6"
    >
      {errorMsg && (
        <div className="rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Section 1: Private Contact Details */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#191D1F]">
            1. Learner Contact Details
          </h2>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F8014]">
            <Lock className="h-3.5 w-3.5" />
            Protected & masked publicly
          </span>
        </div>
        <p className="mt-1 text-xs text-[#475569]">
          Only your first name and location appear publicly. Contact details remain protected
          until an instructor unlocks your lead.
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-[#191D1F]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rohan Kulkarni"
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 12345"
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>

          <fieldset className="mt-4">
            <legend className="block text-sm font-semibold text-[#191D1F]">
              How may instructors contact you? *
            </legend>
            <div className="mt-2 flex flex-wrap gap-4">
              {([
                ["phone", "Phone"],
                ["whatsapp", "WhatsApp"],
                ["email", "Email"],
              ] as const).map(([preference, label]) => (
                <label
                  key={preference}
                  className="inline-flex items-center gap-2 text-sm text-[#475569]"
                >
                  <input
                    type="checkbox"
                    checked={contactPreferences.includes(preference)}
                    onChange={() =>
                      setContactPreferences((previous) =>
                        previous.includes(preference)
                          ? previous.filter((item) => item !== preference)
                          : [...previous, preference]
                      )
                    }
                    className="h-4 w-4 accent-[#0F8014]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rohan.k@gmail.com"
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      <hr className="border-[#E5E7EB]" />

      {/* Section 2: Learning Need & Location */}
      <div>
        <h2 className="text-base font-bold text-[#191D1F]">
          2. Learning Requirement
        </h2>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Teaching Mode *
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as RequestMode)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            >
              <option value="Online">Online (1-on-1 Live)</option>
              <option value="In-Person">              In-Person</option>
              <option value="Hybrid">Hybrid (Online + In-Person)</option>
            </select>
          </div>

          {mode === "Online" ? (
            <div className="rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-3 text-sm text-[#475569]">
              <p className="font-semibold text-[#191D1F]">Location</p>
              <p className="mt-1">Online lessons do not require a city or state.</p>
            </div>
          ) : (
            <div className="sm:col-span-2">
              <IndiaLocationPicker
                idPrefix="learner-location"
                city={city}
                state={state}
                onChange={(nextCity, nextState) => {
                  setCity(nextCity);
                  setState(nextState);
                }}
              />
            </div>
          )}
        </div>

        {/* Subjects */}
        <div className="mt-4">
          <label className="block text-sm font-semibold text-[#191D1F]">
            Skills or Subjects Needed *
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {subjects.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#191D1F]"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeSubject(tag)}
                  className="text-[#475569] hover:text-red-600"
                  aria-label={`Remove ${tag}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSubject(subjectInput);
                }
              }}
              placeholder="Type a skill or subject and press Add (e.g. guitar, React)"
              className="flex-1 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addSubject(subjectInput)}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>

          <LearningSkillPicker
            catalog={catalog}
            selectedSkillIds={skillIds}
            onSelectSkill={addCatalogSkill}
          />
        </div>

        {/* Headline */}
        <div className="mt-4">
          <label className="block text-sm font-semibold text-[#191D1F]">
            Requirement Headline *
          </label>
          <input
            type="text"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="e.g. Need help with Data Structures & C++ for semester exams"
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Description */}
        <div className="mt-4">
          <label className="block text-sm font-semibold text-[#191D1F]">
            Detailed Description *
          </label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share your current level, exam/project timeline, and what you want to focus on..."
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Preferred Timings
            </label>
            <input
              type="text"
              value={preferredTimings}
              onChange={(e) => setPreferredTimings(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Current Skill Level
            </label>
            <input
              type="text"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              placeholder="e.g. Class 12 CBSE, B.Tech, Working Professional"
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      <hr className="border-[#E5E7EB]" />

      {/* Section 3: Budget */}
      <div>
        <h2 className="text-base font-bold text-[#191D1F]">
          3. Your Learning Budget (INR)
        </h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Budget Amount (₹) *
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#475569]">
                ₹
              </span>
              <input
                type="number"
                required
                min={50}
                step="10"
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                className="w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] py-2 pl-8 pr-3.5 text-sm font-semibold text-[#191D1F] tabular-nums focus:border-[#0F8014] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Billing Frequency *
            </label>
            <select
              value={budgetFrequency}
              onChange={(e) =>
                setBudgetFrequency(e.target.value as BudgetFrequency)
              }
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            >
              <option value="Per Hour">Per Hour</option>
              <option value="Per Month">Per Month</option>
              <option value="Fixed Project">Fixed Project</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#0F8014]" />
            Posting is <strong className="text-[#191D1F]">100% free</strong> for learners.
          </span>
          <span>
            Public badge preview:{" "}
            <strong className="text-[#0F8014]">
              {Number.isFinite(parsedBudget) && parsedBudget > 0
                ? formatBudgetBadge(parsedBudget, budgetFrequency)
                : "—"}
            </strong>{" "}
            • Instructor lead-unlock fee: <strong className="text-[#191D1F]">{estimatedUnlockCost} Credits</strong>
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#191D1F]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-[6px] bg-[#0F8014] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C6506] disabled:opacity-60 transition-colors"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Publishing Requirement..." : "Publish Requirement"}
        </button>
      </div>
    </form>
  );
}
