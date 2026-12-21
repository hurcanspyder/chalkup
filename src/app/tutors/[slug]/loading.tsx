export default function TutorProfileLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10" aria-busy="true">
      <div className="h-4 w-44 rounded bg-slate-200 motion-safe:animate-pulse" />
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-6 sm:p-8 motion-safe:animate-pulse">
            <div className="flex items-center gap-5">
              <div className="h-20 w-20 rounded-full bg-slate-200 shrink-0" />
              <div className="flex-1 space-y-2.5">
                <div className="h-6 w-52 rounded bg-slate-200" />
                <div className="h-4 w-72 max-w-full rounded bg-slate-100" />
                <div className="h-3 w-48 rounded bg-slate-100" />
              </div>
            </div>
            <div className="mt-6 space-y-2 border-t border-[#E5E7EB] pt-6">
              <div className="h-4 w-full rounded bg-slate-100" />
              <div className="h-4 w-5/6 rounded bg-slate-100" />
              <div className="h-4 w-2/3 rounded bg-slate-100" />
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 rounded-[8px] border border-[#E5E7EB] bg-white p-6 space-y-4 motion-safe:animate-pulse">
          <div className="h-8 w-full rounded bg-slate-200" />
          <div className="h-10 w-full rounded bg-slate-100" />
          <div className="h-10 w-full rounded bg-emerald-100" />
        </div>
      </div>
    </div>
  );
}
