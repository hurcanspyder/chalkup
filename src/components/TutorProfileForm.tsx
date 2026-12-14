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
import type { TeachingMode, TutorProfile } from "@/lib/types";
import { Avatar } from "./Avatar";
import { useWallet } from "./WalletProvider";

export function TutorProfileForm({
  initialTutor,
}: {
  initialTutor: TutorProfile | null;
}) {
  const router = useRouter();
  const { user, creditsBalance, transactions, openBuyCreditsModal } = useWallet();

  const [fullName, setFullName] = useState(
    initialTutor?.full_name || user?.full_name || ""
  );
  const [headline, setHeadline] = useState(initialTutor?.headline || "");
  const [bio, setBio] = useState(initialTutor?.bio || "");
  const [education, setEducation] = useState(initialTutor?.education || "");
  const [subjects, setSubjects] = useState<string[]>(
    initialTutor?.subjects || ["Python", "DSA"]
  );
  const [subjectInput, setSubjectInput] = useState("");
  const [hourlyFee, setHourlyFee] = useState(
    initialTutor ? String(initialTutor.hourly_fee) : "650"
  );
  const [teachingMode, setTeachingMode] = useState<TeachingMode>(
    initialTutor?.teaching_mode || "Both"
  );
  const [city, setCity] = useState(initialTutor?.city || "Bengaluru");
  const [availability, setAvailability] = useState(
    initialTutor?.availability || "Weekdays 7 PM – 10 PM IST & Weekends"
  );
  const [yearsExperience, setYearsExperience] = useState(
    initialTutor ? String(initialTutor.years_experience) : "4"
  );
  const [languagesText, setLanguagesText] = useState(
    initialTutor?.languages?.join(", ") || "English, Hindi"
  );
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
      formData.append("teachingMode", teachingMode);
      formData.append("city", city);
      formData.append("availability", availability);
      formData.append("yearsExperience", yearsExperience);
      formData.append("languages", languagesText);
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
      setSuccessMsg("Your public tutor profile has been saved.");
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
          <div className="flex items-center gap-4">
            <Avatar name={fullName || "Tutor"} src={avatarPreview} size="xl" />
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-100">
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
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:bg-[#FAF9F6]"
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
            <CheckCircle2 className="h-4 w-4 text-[#059669]" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#1E293B]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1E293B]">
              Education & Degrees *
            </label>
            <input
              type="text"
              required
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              placeholder="e.g. B.Tech CSE, NIT Surathkal"
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1E293B]">
            Professional Headline *
          </label>
          <input
            type="text"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="e.g. Senior Software Engineer & DSA / Python Mentor"
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1E293B]">
            Teaching Bio & Methodology *
          </label>
          <textarea
            required
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1E293B]">
            Subjects Taught *
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {subjects.map((subj) => (
              <span
                key={subj}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#1E293B]"
              >
                {subj}
                <button
                  type="button"
                  onClick={() =>
                    setSubjects((prev) => prev.filter((item) => item !== subj))
                  }
                  className="text-[#475569] hover:text-red-600"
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
                  addSubject();
                }
              }}
              placeholder="Add subject (e.g. Calculus, SQL)"
              className="flex-1 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={addSubject}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-semibold text-[#1E293B] hover:bg-[#FAF9F6]"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#1E293B]">
              Hourly Fee (₹/hr) *
            </label>
            <input
              type="number"
              required
              min={100}
              value={hourlyFee}
              onChange={(e) => setHourlyFee(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm font-semibold text-[#1E293B] tabular-nums focus:border-[#D97706] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1E293B]">
              Years Experience
            </label>
            <input
              type="number"
              min={0}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] tabular-nums focus:border-[#D97706] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1E293B]">
              Teaching Mode
            </label>
            <select
              value={teachingMode}
              onChange={(e) => setTeachingMode(e.target.value as TeachingMode)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
            >
              <option value="Both">Online & In-Person</option>
              <option value="Online">Online Only</option>
              <option value="In-Person">In-Person Only</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#1E293B]">
              City / Location
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1E293B]">
              Languages Spoken
            </label>
            <input
              type="text"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#1E293B]">
            Weekly Availability
          </label>
          <input
            type="text"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-[6px] bg-[#D97706] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] disabled:opacity-60 transition-colors"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving Profile..." : "Save Tutor Profile"}
          </button>
        </div>
      </form>

      {/* Right: Tutor Wallet & Credit Transactions */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Tutor Credit Wallet
            </span>
            <Coins className="h-4 w-4 text-[#D97706]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#1E293B] tabular-nums">
            {formatCredits(creditsBalance)}{" "}
            <span className="text-sm font-semibold text-[#475569]">Credits</span>
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Account: {user?.full_name} ({user?.email})
          </p>
          <button
            type="button"
            onClick={() => openBuyCreditsModal()}
            className="mt-4 w-full rounded-[6px] bg-[#D97706] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B45309] transition-colors"
          >
            + Buy Credits
          </button>
        </div>

        <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-5">
          <h3 className="text-sm font-bold text-[#1E293B]">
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
                    <p className="text-xs font-semibold text-[#1E293B] truncate">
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
                      tx.amount_credits >= 0 ? "text-[#059669]" : "text-[#1E293B]"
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
      </aside>
    </div>
  );
}
