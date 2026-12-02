export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border/70" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 px-5 py-4">
          <div className="skeleton h-6 w-24" />
          <div className="skeleton h-4 w-32" />
          <div className="skeleton ml-auto h-4 w-20" />
          <div className="skeleton hidden h-4 w-24 sm:block" />
        </div>
      ))}
    </div>
  );
}
