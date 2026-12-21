import { ListingSkeleton } from "@/components/ListingSkeleton";

export default function SkillLandingLoading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-busy="true">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-9 motion-safe:animate-pulse space-y-3">
        <div className="h-3 w-28 rounded bg-emerald-100" />
        <div className="h-8 w-80 max-w-full rounded bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
      </div>
      <ListingSkeleton variant="tutor" />
    </main>
  );
}
