export default function AdminSectionLoading() {
  return (
    <div className="space-y-6 max-w-6xl animate-pulse">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-32 rounded bg-orange/35" />
          <div className="h-8 w-56 rounded-lg bg-navy/10" />
        </div>
        <div className="h-10 w-40 rounded-xl bg-navy/10" />
      </div>

      <div className="rounded-2xl bg-white p-4 border border-navy/10 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="h-10 flex-1 rounded-xl bg-offwhite" />
        <div className="h-10 w-full sm:w-44 rounded-xl bg-offwhite" />
      </div>

      <div className="rounded-2xl bg-white border border-navy/10 shadow-sm overflow-hidden">
        <div className="h-11 bg-offwhite border-b border-navy/10" />
        <div className="divide-y divide-navy/10">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1">
                <div className="h-12 w-14 rounded-lg bg-navy/5 shrink-0" />
                <div className="space-y-2 flex-1 max-w-xs">
                  <div className="h-4 w-3/4 rounded bg-navy/10" />
                  <div className="h-3 w-1/2 rounded bg-navy/5" />
                </div>
              </div>
              <div className="h-7 w-24 rounded-lg bg-navy/5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
