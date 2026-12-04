export function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-8" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
        <span
          className="h-5 w-5 animate-spin rounded-full border-2 border-navy-800 border-t-transparent"
          aria-hidden="true"
        />
        <span>Loading view...</span>
      </div>
    </div>
  );
}
