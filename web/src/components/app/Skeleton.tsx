export function PageSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <div className="space-y-3">
        <div className="skeleton h-4 w-40" />
        <div className="skeleton h-9 w-72" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-36 rounded-2xl" />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-px overflow-hidden rounded-2xl">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-[76px] rounded-none" />)}
        </div>
        <div className="skeleton h-64 rounded-2xl" />
      </div>
    </div>
  );
}
