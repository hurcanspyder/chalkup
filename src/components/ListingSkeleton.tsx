export function ListingSkeleton({
  variant,
  count = 6,
}: {
  variant: "request" | "tutor";
  count?: number;
}) {
  const isRequest = variant === "request";
  const safeCount = Math.max(1, Math.min(12, count));

  return (
    <div
      role="status"
      aria-label={isRequest ? "Loading student requirements" : "Loading instructors"}
      aria-busy="true"
      className={`mt-4 grid grid-cols-1 ${
        isRequest
          ? "gap-4 md:grid-cols-2"
          : "gap-5 md:grid-cols-2 lg:grid-cols-3"
      }`}
    >
      <span className="sr-only">
        {isRequest ? "Loading student requirements" : "Loading instructors"}
      </span>
      {Array.from({ length: safeCount }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="motion-safe:animate-pulse rounded-[8px] border border-[#E5E7EB] bg-white p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div
                className={`shrink-0 rounded-full bg-slate-200 ${
                  isRequest ? "h-9 w-9" : "h-14 w-14"
                }`}
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
            <div className="h-6 w-20 rounded bg-emerald-50" />
          </div>
          <div className="mt-4 h-4 w-4/5 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-full rounded bg-slate-100" />
          <div className="mt-2 h-3 w-3/4 rounded bg-slate-100" />
          <div className="mt-4 flex gap-2">
            <div className="h-5 w-16 rounded-full bg-slate-100" />
            <div className="h-5 w-20 rounded-full bg-slate-100" />
            <div className="h-5 w-14 rounded-full bg-slate-100" />
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <div className="h-3 w-24 rounded bg-slate-100" />
            <div className="h-8 w-28 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
