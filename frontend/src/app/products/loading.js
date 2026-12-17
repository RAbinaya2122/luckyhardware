export default function ProductsLoading() {
  return (
    <div className="bg-offwhite py-6 sm:py-14">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 space-y-5 sm:space-y-8 animate-pulse">
        <div className="rounded-2xl sm:rounded-3xl bg-navy px-5 py-6 sm:px-10 sm:py-10 shadow-md space-y-3">
          <div className="h-3 w-28 rounded bg-orange/50" />
          <div className="h-8 sm:h-10 w-64 sm:w-80 rounded-lg bg-white/15" />
          <div className="h-4 w-full max-w-xl rounded bg-white/10" />
        </div>

        <div className="rounded-2xl bg-white p-3.5 sm:p-6 border border-navy/10 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="h-10 flex-1 rounded-xl bg-offwhite" />
            <div className="h-10 w-full md:w-44 rounded-xl bg-offwhite" />
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-8 w-24 rounded-full bg-offwhite" />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5 lg:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl sm:rounded-2xl bg-white border border-navy/10 overflow-hidden"
            >
              <div className="h-24 sm:h-44 w-full bg-navy/5" />
              <div className="p-3 sm:p-4 space-y-2.5">
                <div className="h-3 w-20 rounded bg-navy/10" />
                <div className="h-4 w-4/5 rounded bg-navy/10" />
                <div className="h-3 w-2/3 rounded bg-navy/5" />
                <div className="pt-2 border-t border-navy/10 flex items-center justify-between">
                  <div className="h-5 w-16 rounded bg-navy/10" />
                  <div className="h-8 w-20 rounded-xl bg-navy/10" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
