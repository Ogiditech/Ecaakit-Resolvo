// Glass-style loading placeholders.

// A <span> (display: block) so it is valid inside text elements like <p> while numbers load.
export function Bone({ className = '', style }) {
  return (
    <span
      style={style}
      className={`block animate-shimmer rounded-lg bg-[linear-gradient(90deg,rgb(var(--line)/.07),rgb(var(--line)/.18),rgb(var(--line)/.07))] bg-[length:200%_100%] ${className}`}
    />
  );
}

export function CardSkeleton({ className = '', lines = 3 }) {
  return (
    <div className={`glass space-y-3 p-5 ${className}`} aria-busy="true" aria-label="Loading">
      <Bone className="h-4 w-1/3" />
      {Array.from({ length: lines }).map((_, i) => (
        <Bone key={i} className="h-3" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 6, className = '' }) {
  return (
    <div className={`grid gap-3 ${className}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="glass flex gap-4 p-4">
          <Bone className="h-11 w-11 shrink-0 !rounded-full" />
          <div className="flex-1 space-y-2.5">
            <Bone className="h-3.5 w-1/3" />
            <Bone className="h-3 w-3/4" />
            <Bone className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Bone className="h-8 w-64" />
      <div className="grid gap-4 lg:grid-cols-3">
        <CardSkeleton className="h-44 lg:col-span-2" />
        <CardSkeleton className="h-44" />
        <CardSkeleton className="h-72 lg:col-span-2" lines={5} />
        <CardSkeleton className="h-72" lines={4} />
      </div>
    </div>
  );
}
