"use client";

import { useState } from "react";
import { useClaimSuccess } from "./ClaimSuccessContext";

const MOCK_CLAIMS = [
  { amount: "2.45", asset: "ETH", protocol: "ENS Old Deeds" },
  { amount: "14.2", asset: "WETH", protocol: "SAI Redemption" },
  { amount: "0.083", asset: "ETH", protocol: "EtherDelta ETH" },
  { amount: "1250", asset: "DAI", protocol: "Rari Capital" },
];

export function MockClaimCard() {
  const { showSuccess } = useClaimSuccess();
  const [selectedIdx, setSelectedIdx] = useState(0);

  const claim = MOCK_CLAIMS[selectedIdx];

  return (
    <div className="rounded-xl border border-dashed border-uf-accent/40 bg-uf-surface/50 p-4">
      <div className="flex items-center gap-1.5 mb-3">
        <span className="text-xs font-mono text-uf-accent/70 bg-uf-accent/10 px-2 py-0.5 rounded">
          DEV
        </span>
        <span className="text-xs text-uf-muted">Mock claim card</span>
      </div>

      {/* Claim selector */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {MOCK_CLAIMS.map((c, i) => (
          <button
            key={i}
            onClick={() => setSelectedIdx(i)}
            className={`text-xs px-2 py-1 rounded transition-colors ${
              i === selectedIdx
                ? "bg-uf-accent/20 text-uf-accent border border-uf-accent/40"
                : "bg-uf-border/50 text-uf-muted hover:text-uf-text border border-transparent"
            }`}
          >
            {c.amount} {c.asset}
          </button>
        ))}
      </div>

      <div className="text-sm text-uf-muted mb-3">
        <span className="text-uf-success font-semibold">{claim.amount} {claim.asset}</span>
        {" "}from <span className="text-uf-text">{claim.protocol}</span>
      </div>

      <button
        onClick={() =>
          showSuccess({
            amount: claim.amount,
            asset: claim.asset,
            protocol: claim.protocol,
            address: "0xef764bac8a438e7e498c2e5fccf0f174c3e3f8db",
            txHash: "0xabc123def456abc123def456abc123def456abc123def456abc123def456abc123" as `0x${string}`,
          })
        }
        className="w-full rounded-lg bg-uf-success px-4 py-2 text-sm font-semibold text-uf-bg hover:brightness-110 transition-all"
      >
        Simulate Claim Success →
      </button>
    </div>
  );
}
