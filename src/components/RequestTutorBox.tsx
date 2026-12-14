"use client";

import React, { useState } from "react";
import { CheckCircle2, Send, X } from "lucide-react";

export function RequestTutorBox({
  tutorId,
  tutorName,
  teachingMode,
}: {
  tutorId: string;
  tutorName: string;
  teachingMode: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [preferredMode, setPreferredMode] = useState(
    teachingMode === "In-Person" ? "In-Person" : "Online"
  );
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/tutors/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tutorId,
          studentName,
          studentEmail,
          studentPhone,
          preferredMode,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send request");
      setSent(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Request failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSent(false);
          setIsOpen(true);
        }}
        className="w-full rounded-[6px] bg-[#D97706] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] transition-colors"
      >
        Request This Tutor
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[8px] border border-[#E5E7EB] bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#FAF9F6] px-5 py-3.5">
              <h3 className="text-base font-bold text-[#1E293B]">
                Request {tutorName}
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-[6px] p-1 text-[#475569] hover:text-[#1E293B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5">
              {sent ? (
                <div className="py-4 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-[#059669]" />
                  <p className="mt-3 text-base font-bold text-[#1E293B]">
                    Inquiry sent to {tutorName}!
                  </p>
                  <p className="mt-1 text-sm text-[#475569]">
                    They will reach out to your phone or email shortly to schedule a demo
                    session.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="mt-5 rounded-[6px] bg-[#1E293B] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {errorMsg && (
                    <p className="rounded-[6px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      {errorMsg}
                    </p>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B]">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="mt-1 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1E293B]">
                        Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={studentPhone}
                        onChange={(e) => setStudentPhone(e.target.value)}
                        placeholder="+91 98..."
                        className="mt-1 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1E293B]">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={studentEmail}
                        onChange={(e) => setStudentEmail(e.target.value)}
                        placeholder="you@email.com"
                        className="mt-1 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B]">
                      Preferred Mode
                    </label>
                    <select
                      value={preferredMode}
                      onChange={(e) => setPreferredMode(e.target.value)}
                      className="mt-1 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
                    >
                      <option value="Online">Online</option>
                      <option value="In-Person">In-Person</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B]">
                      Learning Goal / Message *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Topics you need help with and preferred timings..."
                      className="mt-1 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1E293B] focus:border-[#D97706] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#D97706] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {sending ? "Sending Request..." : "Send Request"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
