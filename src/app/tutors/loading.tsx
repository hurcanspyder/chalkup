import { ListingSkeleton } from "@/components/ListingSkeleton";

export default function TutorsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10" aria-busy="true">
      <div className="space-y-2 motion-safe:animate-pulse">
        <div className="h-8 w-80 max-w-full rounded bg-slate-200" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-100" />
      </div>
      <div className="mt-6 h-16 rounded-[8px] border border-[#E5E7EB] bg-white motion-safe:animate-pulse" />
      <ListingSkeleton variant="tutor" />
    </div>
  );
}
