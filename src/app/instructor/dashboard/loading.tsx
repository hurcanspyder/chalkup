export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 motion-safe:animate-pulse" aria-busy="true">
      <div className="h-8 w-64 rounded bg-slate-200" />
      <div className="mt-2 h-4 w-96 max-w-full rounded bg-slate-100" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-24 rounded-lg border border-[#E5E7EB] bg-white p-4" />
        ))}
      </div>
      <div className="mt-8 h-48 rounded-lg border border-[#E5E7EB] bg-white" />
    </div>
  );
}
