function Skeleton({ className = '', ...props }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-slate-200 dark:bg-slate-800 ${className}`}
      {...props}
    />
  );
}

function SkeletonCard() {
  return (
    <div role="status" aria-label="Loading warranty" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <Skeleton className="h-4 w-2/5" />
      <Skeleton className="mt-4 h-6 w-3/4" />
      <Skeleton className="mt-3 h-4 w-1/2" />
      <Skeleton className="mt-6 h-9 w-28 rounded-lg" />
    </div>
  );
}

function SkeletonRow() {
  return (
    <div role="status" aria-label="Loading row" className="flex items-center gap-4 border-b border-slate-100 py-4 dark:border-slate-800">
      <Skeleton className="size-10 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="mt-2 h-3 w-1/2" />
      </div>
      <Skeleton className="h-6 w-24 rounded-full" />
    </div>
  );
}

export { SkeletonCard, SkeletonRow };
export default Skeleton;
