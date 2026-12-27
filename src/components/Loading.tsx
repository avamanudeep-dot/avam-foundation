// shown at once while a page is being fetched, so a tap never looks ignored
export default function Loading() {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-sm font-semibold text-brand-green">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-100 border-t-brand-green" />
      Please wait…
    </div>
  );
}
