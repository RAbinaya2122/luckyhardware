export default function Loading() {
  return (
    <div className="bg-offwhite min-h-[50vh] flex items-center justify-center p-8">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 rounded-full border-4 border-navy/15 border-t-orange animate-spin" />
        <p className="text-xs font-semibold uppercase tracking-wider text-navy/60">
          Loading Lucky Hardwares...
        </p>
      </div>
    </div>
  );
}
