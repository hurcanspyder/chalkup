"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { UserProfile } from "@/lib/types";

export function AuthForm({
  mode,
  nextPath,
  callbackError,
}: {
  mode: "sign-in" | "sign-up";
  nextPath: string;
  callbackError?: boolean;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<UserProfile["role"]>("tutor");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const configured = isSupabaseConfigured();
  const redirectPath =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  async function resendOtp() {
    setMessage(null);
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Supabase is not configured. Add the project URL and anon key to .env.local.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode !== "sign-up") return;
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (error) throw error;
      setOtp("");
      setOtpSent(true);
      setMessage("A new 6-digit code was sent to your email.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not resend the code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setErrorMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Supabase is not configured. Add the project URL and anon key to .env.local.");
      return;
    }

    setSubmitting(true);
    try {
      if (!otpSent) {
        if (mode === "sign-up") {
          if (!fullName.trim()) throw new Error("Enter your full name.");
          if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
          const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { full_name: fullName.trim(), role },
            },
          });
          if (error) throw error;
          if (data.session) {
            router.replace(redirectPath);
            router.refresh();
            return;
          }
          setOtp("");
          setOtpSent(true);
          setMessage("Enter the 6-digit code sent to your email.");
        } else {
          const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (error) throw error;
          router.replace(redirectPath);
          router.refresh();
        }
      } else {
        const { error } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otp.trim(),
          type: "email",
        });
        if (error) throw error;
        router.replace(redirectPath);
        router.refresh();
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-[#191D1F]">
        {mode === "sign-in" ? "Welcome back" : "Create your Chalkup account"}
      </h1>
      <p className="mt-2 text-sm text-[#475569]">
        {mode === "sign-in"
          ? "Sign in with your email and password."
          : "Use your email to create an instructor or learner account with a 6-digit code."}
      </p>

      {!configured && (
        <div className="mt-5 rounded-[6px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Supabase login is not enabled. Add the Supabase URL and anon key to{" "}
          <code>.env.local</code>, then restart the app.
        </div>
      )}
      {callbackError && (
        <div role="alert" className="mt-5 rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          The previous email confirmation link could not be verified. Request a new sign-up verification code.
        </div>
      )}
      {errorMessage && (
        <div role="alert" className="mt-5 rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </div>
      )}
      {message && (
        <div role="status" className="mt-5 rounded-[6px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {mode === "sign-up" && (
          <>
            <label className="block text-sm font-semibold text-[#191D1F]">
              Full name
              <input
                autoComplete="name"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2.5 font-normal focus:border-[#0F8014] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block text-sm font-semibold text-[#191D1F]">
              I’m joining as
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as UserProfile["role"])}
                className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2.5 font-normal focus:border-[#0F8014] focus:bg-white focus:outline-none"
              >
                <option value="tutor">Instructor</option>
                <option value="student">Learner</option>
              </select>
            </label>
          </>
        )}
        <label className="block text-sm font-semibold text-[#191D1F]">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            readOnly={otpSent}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2.5 font-normal read-only:text-[#64748B] focus:border-[#0F8014] focus:bg-white focus:outline-none"
          />
        </label>
        {!otpSent && (
          <label className="block text-sm font-semibold text-[#191D1F]">
            Password
            <input
              type="password"
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              minLength={mode === "sign-up" ? 8 : undefined}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2.5 font-normal focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
            {mode === "sign-up" && (
              <span className="mt-1 block text-xs font-normal text-[#64748B]">
                Use at least 8 characters.
              </span>
            )}
          </label>
        )}
        {otpSent && (
          <label className="block text-sm font-semibold text-[#191D1F]">
            6-digit code
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2.5 text-center font-semibold tracking-[0.4em] focus:border-[#0F8014] focus:bg-white focus:outline-none"
            />
          </label>
        )}
        <button
          type="submit"
          disabled={!configured || submitting}
          className="w-full rounded-[6px] bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting
            ? "Please wait..."
            : otpSent
              ? "Verify code"
              : mode === "sign-in"
                ? "Sign in"
                : "Send verification code"}
        </button>
        {otpSent && (
          <div className="flex justify-between gap-3 text-sm">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setOtp("");
                setOtpSent(false);
                setMessage(null);
              }}
              className="font-semibold text-[#475569] hover:text-[#191D1F]"
            >
              Change email
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={resendOtp}
              className="font-semibold text-[#0C6506] hover:underline"
            >
              Send a new code
            </button>
          </div>
        )}
      </form>

      <p className="mt-5 text-center text-sm text-[#475569]">
        {mode === "sign-in" ? "New to Chalkup?" : "Already have an account?"}{" "}
        <Link
          href={`${mode === "sign-in" ? "/auth/sign-up" : "/auth/sign-in"}?next=${encodeURIComponent(redirectPath)}`}
          className="font-semibold text-[#0C6506] hover:underline"
        >
          {mode === "sign-in" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}
