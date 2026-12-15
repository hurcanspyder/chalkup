"use client";

import Link from "next/link";
import type { InstructorDashboardData } from "@/lib/types";
import { formatCredits } from "@/lib/pricing";

function currency(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export function InstructorDashboard({ data }: { data: InstructorDashboardData }) {
  const { profile, leads, responses, inquiries, transactions, notifications } = data;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#0F8014]">Instructor workspace</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Your instructor dashboard</h1>
          <p className="mt-2 text-sm text-[#475569]">Track credits, learner responses, unlocked leads, and profile performance.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold hover:bg-[#FAF9F6]">Browse requirements</Link>
          <Link href="/tutor/profile" className="rounded-md bg-[#0F8014] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0C6506]">Edit profile</Link>
        </div>
      </header>

      {!profile && <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Create an instructor profile to respond to requirements and access learner leads.</div>}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-sm text-[#475569]">Available credits</p><p className="mt-1 text-2xl font-bold">{formatCredits(data.credits_balance)}</p></div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-sm text-[#475569]">Unlocked leads</p><p className="mt-1 text-2xl font-bold">{leads.length}</p></div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-sm text-[#475569]">Profile views</p><p className="mt-1 text-2xl font-bold">{data.profile_views}</p></div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="text-sm text-[#475569]">Saved by learners</p><p className="mt-1 text-2xl font-bold">{data.saved_count}</p></div>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Requirement responses</h2>
        {responses.length === 0 ? <p className="mt-3 rounded-lg border border-[#E5E7EB] bg-white p-5 text-sm text-[#64748B]">You haven’t responded to any requirements yet.</p> : (
          <div className="mt-3 space-y-2">
            {responses.map((response) => <article key={response.id} className="rounded-lg border border-[#E5E7EB] bg-white p-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">Requirement response</p><span className="text-xs capitalize text-[#475569]">{response.status}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-[#475569]">{response.message}</p><p className="mt-2 text-xs text-[#64748B]">Sent {new Date(response.created_at).toLocaleDateString()}</p></article>)}
          </div>
        )}
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-bold">Unlocked learner leads</h2>
          {leads.length === 0 ? <p className="mt-3 rounded-lg border border-[#E5E7EB] bg-white p-5 text-sm text-[#64748B]">Leads you unlock will appear here with their contact details.</p> : (
            <div className="mt-3 space-y-3">{leads.map((lead) => <article key={lead.request_id} className="rounded-lg border border-[#E5E7EB] bg-white p-4"><h3 className="font-semibold">{lead.headline}</h3><p className="mt-1 text-sm text-[#475569]">{lead.city} · {lead.mode} · {currency(lead.budget_amount)} {lead.budget_frequency.toLowerCase()}</p>{lead.contact && <p className="mt-2 text-sm">Contact: {lead.contact.full_name} · {lead.contact.phone} · {lead.contact.email}</p>}<p className="mt-2 text-xs text-[#64748B]">{formatCredits(lead.credits_spent)} credits · {new Date(lead.unlocked_at).toLocaleDateString()}</p></article>)}</div>
          )}
        </section>
        <section>
          <h2 className="text-xl font-bold">Direct learner inquiries</h2>
          {inquiries.length === 0 ? <p className="mt-3 rounded-lg border border-[#E5E7EB] bg-white p-5 text-sm text-[#64748B]">Inquiries sent from your profile will appear here.</p> : (
            <div className="mt-3 space-y-3">{inquiries.map((inquiry) => <article key={inquiry.id} className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="font-semibold">{inquiry.student_name}</p><p className="mt-1 text-sm text-[#475569]">{inquiry.student_email} · {inquiry.student_phone} · {inquiry.preferred_mode}</p><p className="mt-2 text-sm">{inquiry.message}</p></article>)}</div>
          )}
        </section>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-bold">Credit history</h2>
          {transactions.length === 0 ? <p className="mt-3 rounded-lg border border-[#E5E7EB] bg-white p-5 text-sm text-[#64748B]">Credit purchases and lead unlocks will appear here.</p> : (
            <div className="mt-3 overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">{transactions.map((transaction) => <div key={transaction.id} className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] p-4 last:border-b-0"><div><p className="text-sm font-semibold">{transaction.description}</p><p className="mt-1 text-xs text-[#64748B]">{new Date(transaction.created_at).toLocaleDateString()} · {transaction.status}</p></div><span className={`text-sm font-bold ${transaction.amount_credits < 0 ? "text-red-700" : "text-[#0C6506]"}`}>{transaction.amount_credits > 0 ? "+" : ""}{formatCredits(transaction.amount_credits)}</span></div>)}</div>
          )}
        </section>
        <section>
          <h2 className="text-xl font-bold">Notifications</h2>
          {notifications.length === 0 ? <p className="mt-3 rounded-lg border border-[#E5E7EB] bg-white p-5 text-sm text-[#64748B]">You’re all caught up.</p> : (
            <div className="mt-3 space-y-2">{notifications.map((notification) => <article key={notification.id} className="rounded-lg border border-[#E5E7EB] bg-white p-4"><p className="font-semibold">{notification.title}</p><p className="mt-1 text-sm text-[#475569]">{notification.body}</p></article>)}</div>
          )}
        </section>
      </div>
    </div>
  );
}
