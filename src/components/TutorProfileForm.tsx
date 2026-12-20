"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Coins,
  ExternalLink,
  Plus,
  Save,
  X,
} from "lucide-react";
import { formatCredits, formatInr } from "@/lib/pricing";
import type {
  InstructorPortfolioItem,
  InstructorPricingUnit,
  LearningCatalog,
  TeachingMode,
  TutorProfile,
} from "@/lib/types";
import { Avatar } from "./Avatar";
import { LearningSkillPicker } from "./LearningSkillPicker";
import { useWallet } from "./WalletProvider";

export function TutorProfileForm({
  initialTutor,
  catalog,
}: {
  initialTutor: TutorProfile | null;
  catalog: LearningCatalog;
}) {
  const router = useRouter();
  const {
    user,
    creditsBalance,
    transactions,
    openBuyCreditsModal,
    updateBalanceLocal,
    refreshWallet,
  } = useWallet();

  const [fullName, setFullName] = useState(
    initialTutor?.full_name || user?.full_name || ""
  );
  const [headline, setHeadline] = useState(initialTutor?.headline || "");
  const [bio, setBio] = useState(initialTutor?.bio || "");
  const [education, setEducation] = useState(initialTutor?.education || "");
  const [subjects, setSubjects] = useState<string[]>(initialTutor?.subjects || []);
  const [skillIds, setSkillIds] = useState<string[]>(() => {
    const savedNames = initialTutor?.subjects ?? [];
    return catalog.categories
      .flatMap((category) => category.skills)
      .filter((skill) =>
        savedNames.some((name) => name.toLowerCase() === skill.name.toLowerCase())
      )
      .map((skill) => skill.id);
  });
  const [subjectInput, setSubjectInput] = useState("");
  const [hourlyFee, setHourlyFee] = useState(
    initialTutor ? String(initialTutor.hourly_fee) : "650"
  );
  const [pricingUnit, setPricingUnit] = useState<InstructorPricingUnit>(
    initialTutor?.pricing_unit ?? "hour"
  );
  const [sessionDuration, setSessionDuration] = useState(
    String(initialTutor?.session_duration_minutes ?? 60)
  );
  const [teachingMode, setTeachingMode] = useState<TeachingMode>(
    initialTutor?.teaching_mode || "Both"
  );
  const [city, setCity] = useState(initialTutor?.city || "Bengaluru");
  const [state, setState] = useState(initialTutor?.state ?? "");
  const [pincode, setPincode] = useState(initialTutor?.pincode ?? "");
  const [serviceAreasText, setServiceAreasText] = useState(
    initialTutor?.service_areas?.join(", ") ?? ""
  );
  const [specialistDetails, setSpecialistDetails] = useState(
    initialTutor?.category_details?.details ?? ""
  );
  const [availability, setAvailability] = useState(
    initialTutor?.availability || "Weekdays 7 PM – 10 PM IST & Weekends"
  );
  const [yearsExperience, setYearsExperience] = useState(
    initialTutor ? String(initialTutor.years_experience) : "4"
  );
  const [languagesText, setLanguagesText] = useState(
    initialTutor?.languages?.join(", ") || "English, Hindi"
  );
  const [portfolioItems, setPortfolioItems] = useState<InstructorPortfolioItem[]>(
    initialTutor?.portfolio_items ?? []
  );
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [portfolioType, setPortfolioType] = useState<"image" | "video">("image");
  const [portfolioCaption, setPortfolioCaption] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    initialTutor?.avatar_url || null
  );
  const [savedSlug, setSavedSlug] = useState<string | null>(
    initialTutor?.slug || null
  );
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function addSubject() {
    const clean = subjectInput.trim();
    if (!clean) return;
    if (!subjects.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSubjects((prev) => [...prev, clean]);
    }
    setSubjectInput("");
  }

  function addCatalogSkill(skill: { id: string; name: string }) {
    addSubjectName(skill.name);
    setSkillIds((prev) =>
      prev.includes(skill.id) ? prev : [...prev, skill.id]
    );
  }

  function addSubjectName(name: string) {
    const clean = name.trim();
    if (!clean) return;
    if (!subjects.some((subject) => subject.toLowerCase() === clean.toLowerCase())) {
      setSubjects((prev) => [...prev, clean]);
    }
  }

  function removeSubject(name: string) {
    setSubjects((prev) => prev.filter((subject) => subject !== name));
    const removedSkillIds = new Set(
      catalog.categories
        .flatMap((category) => category.skills)
        .filter((skill) => skill.name.toLowerCase() === name.toLowerCase())
        .map((skill) => skill.id)
    );
    setSkillIds((prev) => prev.filter((id) => !removedSkillIds.has(id)));
  }

  function addPortfolioItem() {
    const url = portfolioUrl.trim();
    try {
      if (new URL(url).protocol !== "https:") {
        setErrorMsg("Portfolio links must use HTTPS.");
        return;
      }
    } catch {
      setErrorMsg("Enter a valid HTTPS portfolio link.");
      return;
    }

    if (portfolioItems.length >= 10) {
      setErrorMsg("You can add up to 10 portfolio links.");
      return;
    }
    if (portfolioItems.some((item) => item.external_url === url)) {
      setErrorMsg("That portfolio link has already been added.");
      return;
    }

    setPortfolioItems((prev) => [
      ...prev,
      {
        media_type: portfolioType,
        external_url: url,
        caption: portfolioCaption.trim(),
      },
    ]);
    setPortfolioUrl("");
    setPortfolioCaption("");
    setErrorMsg(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append("fullName", fullName);
      formData.append("headline", headline);
      formData.append("bio", bio);
      formData.append("education", education);
      formData.append("subjects", subjects.join(","));
      formData.append("hourlyFee", hourlyFee);
      formData.append("pricingUnit", pricingUnit);
      formData.append("sessionDurationMinutes", sessionDuration);
      formData.append("teachingMode", teachingMode);
      formData.append("city", city);
      formData.append("state", state);
      formData.append("pincode", pincode);
      formData.append("serviceAreas", serviceAreasText);
      formData.append("specialistDetails", specialistDetails);
      formData.append("availability", availability);
      formData.append("yearsExperience", yearsExperience);
      formData.append("languages", languagesText);
      formData.append("portfolioItems", JSON.stringify(portfolioItems));
      if (catalog.status === "ready") {
        formData.append("skillIds", JSON.stringify(skillIds));
      }
      if (avatarFile) {
        formData.append("avatar", avatarFile);
      }

      const res = await fetch("/api/tutors", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update tutor profile");

      setSavedSlug(data.tutor.slug);
      if (data.tutor.avatar_url) {
        setAvatarPreview(data.tutor.avatar_url);
      }
      const profileCreationBonus = data.profileCreationBonus;
      if (profileCreationBonus && Number.isFinite(Number(profileCreationBonus.new_balance))) {
        updateBalanceLocal(Number(profileCreationBonus.new_balance));
      }
      if (profileCreationBonus?.status === "awarded") {
        await refreshWallet();
        setSuccessMsg(
          "Your instructor profile is saved. You received 120 bonus credits as one of the first 200 profile creators."
        );
      } else if (profileCreationBonus?.status === "campaign_full") {
        setSuccessMsg(
          "Your instructor profile has been saved. The first-200 profile bonus has been fully claimed."
        );
      } else {
        setSuccessMsg("Your public instructor profile has been saved.");
      }
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Profile Editor Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-8 rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8 space-y-5"
      >
        {!initialTutor && (
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
            <Coins className="mt-0.5 h-5 w-5 shrink-0 text-[#0F8014]" aria-hidden="true" />
            <p>
              <span className="font-bold">New profile bonus:</span> The first 200 instructor
              profiles receive 120 credits each while campaign spots remain. Credits are added
              automatically after you save your profile.
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
          <div className="flex items-center gap-4">
            <Avatar name={fullName || "Instructor"} src={avatarPreview} size="xl" />
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#191D1F] hover:bg-slate-100">
                <Camera className="h-3.5 w-3.5" />
                Upload Photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <p className="mt-1 text-xs text-[#475569]">
                PNG, JPG, or WEBP • Stored via Supabase Storage
              </p>
            </div>
          </div>

          {savedSlug && (
            <Link
              href={`/tutors/${savedSlug}`}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
            >
              View Public Profile
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 rounded-[6px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-[#0F8014]" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Qualifications / Certifications (optional)
            </label>
            <input
              type="text"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              placeholder="Academic qualifications are optional"
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#191D1F]">
            Short Introduction *
          </label>
          <input
            type="text"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="e.g. Guitar instructor, Python mentor, swimming coach"
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#191D1F]">
            Detailed Biography & Teaching Approach *
          </label>
          <textarea
            required
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#191D1F]">
            Skills Taught *
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {subjects.map((subj) => (
              <span
                key={subj}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#191D1F]"
              >
                {subj}
                <button
                  type="button"
                  onClick={() => removeSubject(subj)}
                  aria-label={`Remove ${subj}`}
                  className="text-[#475569] hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <LearningSkillPicker
            catalog={catalog}
            selectedSkillIds={skillIds}
            onSelectSkill={addCatalogSkill}
          />
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSubject();
                }
              }}
              placeholder="Add another skill (e.g. Calculus, SQL)"
              className="flex-1 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={addSubject}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Rate Amount (₹) *
            </label>
            <input
              type="number"
              required
              min={100}
              value={hourlyFee}
              onChange={(e) => setHourlyFee(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm font-semibold text-[#191D1F] tabular-nums focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Rate Unit
            </label>
            <select
              value={pricingUnit}
              onChange={(e) => setPricingUnit(e.target.value as InstructorPricingUnit)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            >
              <option value="hour">Per hour</option>
              <option value="session">Per session</option>
            </select>
          </div>

          {pricingUnit === "session" && (
            <div>
              <label className="block text-sm font-semibold text-[#191D1F]">
                Session Length (minutes)
              </label>
              <input
                type="number"
                min={15}
                max={480}
                step={15}
                value={sessionDuration}
                onChange={(e) => setSessionDuration(e.target.value)}
                className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] tabular-nums focus:border-[#0F8014] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Years Experience
            </label>
            <input
              type="number"
              min={0}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] tabular-nums focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Teaching Mode
            </label>
            <select
              value={teachingMode}
              onChange={(e) => setTeachingMode(e.target.value as TeachingMode)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            >
              <option value="Both">Online & In-Person</option>
              <option value="Online">Online Only</option>
              <option value="In-Person">In-Person Only</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              City
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              State
            </label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Pincode
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#191D1F]">
            Languages Spoken
          </label>
          <input
            type="text"
            value={languagesText}
            onChange={(e) => setLanguagesText(e.target.value)}
            placeholder="English, Hindi"
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#191D1F]">
            Service Areas (comma-separated)
          </label>
          <input
            type="text"
            value={serviceAreasText}
            onChange={(e) => setServiceAreasText(e.target.value)}
            placeholder="Indiranagar, Whitefield"
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#191D1F]">
            Weekly Availability
          </label>
          <input
            type="text"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-[6px] bg-[#0F8014] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C6506] disabled:opacity-60 transition-colors"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving Profile..." : "Save Instructor Profile"}
          </button>
        </div>
      </form>

      {/* Right: Tutor Wallet & Credit Transactions */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Instructor Credit Wallet
            </span>
            <Coins className="h-4 w-4 text-[#0F8014]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#191D1F] tabular-nums">
            {formatCredits(creditsBalance)}{" "}
            <span className="text-sm font-semibold text-[#475569]">Credits</span>
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Account: {user?.full_name} ({user?.email})
          </p>
          <button
            type="button"
            onClick={() => openBuyCreditsModal()}
            className="mt-4 w-full rounded-[6px] bg-[#0F8014] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0C6506] transition-colors"
          >
            + Buy Credits
          </button>
        </div>

        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-5">
          <h3 className="text-sm font-bold text-[#191D1F]">
            Recent Credit Transactions
          </h3>
          <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto">
            {transactions.length === 0 ? (
              <p className="text-xs text-[#475569]">No activity yet.</p>
            ) : (
              transactions.slice(0, 8).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-start justify-between gap-2 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#191D1F] truncate">
                      {tx.description}
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      {new Date(tx.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                      {tx.amount_inr > 0 ? ` • ₹${formatInr(tx.amount_inr)}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold tabular-nums ${
                      tx.amount_credits >= 0 ? "text-[#0F8014]" : "text-[#191D1F]"
                    }`}
                  >
                    {tx.amount_credits >= 0 ? "+" : ""}
                    {formatCredits(tx.amount_credits)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#191D1F]">
            Optional Skill-Specific Details
          </label>
          <textarea
            rows={3}
            value={specialistDetails}
            onChange={(e) => setSpecialistDetails(e.target.value)}
            placeholder="Levels taught, equipment, facilities, or specialist experience"
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </div>

        <section>
          <h2 className="text-sm font-bold text-[#191D1F]">
            Portfolio Links (optional)
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Add up to 10 public HTTPS links to images or videos that showcase your work.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr_auto]">
            <select
              value={portfolioType}
              onChange={(e) => setPortfolioType(e.target.value as "image" | "video")}
              aria-label="Portfolio media type"
              className="rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F]"
            >
              <option value="image">Image</option>
              <option value="video">Video</option>
            </select>
            <input
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://..."
              aria-label="Portfolio link"
              className="min-w-0 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F]"
            />
            <button
              type="button"
              onClick={addPortfolioItem}
              className="inline-flex items-center justify-center gap-1 rounded-[6px] border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
            >
              <Plus className="h-4 w-4" />
              Add Link
            </button>
          </div>
          <input
            type="text"
            value={portfolioCaption}
            onChange={(e) => setPortfolioCaption(e.target.value)}
            placeholder="Optional caption for the next link"
            aria-label="Portfolio link caption"
            className="mt-2 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F]"
          />
          {portfolioItems.length > 0 && (
            <ul className="mt-3 space-y-2">
              {portfolioItems.map((item, index) => (
                <li
                  key={`${item.external_url}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-xs"
                >
                  <span className="min-w-0 truncate text-[#475569]">
                    {item.media_type}: {item.caption || item.external_url}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPortfolioItems((prev) =>
                        prev.filter((_, itemIndex) => itemIndex !== index)
                      )
                    }
                    aria-label={`Remove portfolio link ${index + 1}`}
                    className="shrink-0 text-[#475569] hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
