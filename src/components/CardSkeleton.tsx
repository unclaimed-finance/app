"use client";

interface CardSkeletonProps {
  rows?: number;
  header?: string;
}

export function CardSkeleton({ rows = 1, header }: CardSkeletonProps) {
  if (rows === 1 && !header) {
    return (
      <div className="animate-pulse rounded-xl border border-uf-border bg-uf-surface p-4">
        <div className="flex items-center justify-between">
          <div className="h-4 w-24 rounded bg-uf-border" />
          <div className="h-5 w-32 rounded bg-uf-border" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {header && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">{header}</span>
        </div>
      )}
      {[...Array(rows)].map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl border border-uf-border bg-uf-surface px-4 py-3"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-40 rounded bg-uf-border" />
            <div className="h-4 w-24 rounded bg-uf-border" />
          </div>
        </div>
      ))}
    </div>
  );
}
