"use client";

interface CardErrorProps {
  name: string;
}

export function CardError({ name }: CardErrorProps) {
  return (
    <div className="rounded-xl border border-uf-danger/30 bg-uf-surface px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{name}</span>
        <span className="text-xs text-uf-danger">Failed to load</span>
      </div>
    </div>
  );
}
