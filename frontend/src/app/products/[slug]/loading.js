export default function ProductDetailLoading() {
  return (
    <div className="bg-offwhite py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10 animate-pulse">
        <div className="h-4 w-56 rounded bg-navy/10" />

        <div className="rounded-3xl bg-white border border-navy/10 shadow-sm p-5 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] w-full rounded-2xl bg-offwhite border border-navy/10" />
            </div>
            <div className="lg:col-span-6 space-y-5">
              <div className="h-3 w-32 rounded bg-orange/30" />
              <div className="h-8 w-3/4 rounded-lg bg-navy/10" />
              <div className="h-9 w-36 rounded-lg bg-navy/10" />
              <div className="space-y-2">
                <div className="h-4 w-full rounded bg-navy/5" />
                <div className="h-4 w-5/6 rounded bg-navy/5" />
                <div className="h-4 w-2/3 rounded bg-navy/5" />
              </div>
              <div className="flex gap-4 pt-2">
                <div className="h-11 w-32 rounded-xl bg-offwhite" />
                <div className="h-11 flex-1 rounded-xl bg-orange/30" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
