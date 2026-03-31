"use client";

import { useMemo, useEffect } from "react";
import { X } from "lucide-react";
import type { ClaimSuccessData } from "./ClaimSuccessContext";

const COLORS = [
  "#3B82F6", "#F59E0B", "#22C55E", "#EF4444",
  "#818CF8", "#EC4899", "#FFFFFF", "#F97316",
];

interface ConfettiPiece {
  id: number;
  color: string;
  left: number;
  delay: number;
  duration: number;
  width: number;
  height: number;
  rotation: number;
}

function useConfetti(): ConfettiPiece[] {
  return useMemo(
    () =>
      Array.from({ length: 120 }, (_, i) => ({
        id: i,
        color: COLORS[i % COLORS.length],
        left: Math.random() * 100,
        delay: Math.random() * 2,
        duration: 2.5 + Math.random() * 2,
        width: 6 + Math.random() * 8,
        height: 3 + Math.random() * 6,
        rotation: Math.random() * 360,
      })),
    [],
  );
}

function buildTweetUrl(data: ClaimSuccessData): string {
  const sharePageUrl = `https://unclaimed.finance/share/${data.address}?amount=${encodeURIComponent(data.amount)}&asset=${encodeURIComponent(data.asset)}&protocol=${encodeURIComponent(data.protocol)}`;
  const text = `I just recovered ${data.amount} ${data.asset} from ${data.protocol}! 🎉\n\nCheck if you have unclaimed funds at unclaimed.finance:`;
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(sharePageUrl)}`;
}

export function ClaimSuccessModal({
  data,
  onClose,
}: {
  data: ClaimSuccessData;
  onClose: () => void;
}) {
  const confetti = useConfetti();
  const tweetUrl = buildTweetUrl(data);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // Prevent body scroll while modal open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <>
      <style>{`
        @keyframes confetti-fall {
          0%   { transform: translateY(-20px) rotate(0deg);   opacity: 1; }
          85%  { opacity: 1; }
          100% { transform: translateY(105vh) rotate(800deg); opacity: 0; }
        }
        @keyframes modal-in {
          from { opacity: 0; transform: scale(0.9) translateY(20px); }
          to   { opacity: 1; transform: scale(1)   translateY(0); }
        }
        @keyframes overlay-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes pulse-glow {
          0%, 100% { text-shadow: 0 0 20px rgba(34,197,94,0.4); }
          50%       { text-shadow: 0 0 40px rgba(34,197,94,0.8); }
        }
      `}</style>

      {/* Confetti layer — above overlay */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden"
        style={{ zIndex: 60 }}
      >
        {confetti.map((p) => (
          <div
            key={p.id}
            style={{
              position: "absolute",
              top: "-20px",
              left: `${p.left}%`,
              width: p.width,
              height: p.height,
              backgroundColor: p.color,
              borderRadius: "2px",
              animation: `confetti-fall ${p.duration}s ${p.delay}s ease-in both`,
              transform: `rotate(${p.rotation}deg)`,
            }}
          />
        ))}
      </div>

      {/* Backdrop */}
      <div
        className="fixed inset-0 flex items-center justify-center p-4"
        style={{
          backgroundColor: "rgba(0,0,0,0.8)",
          animation: "overlay-in 0.2s ease-out",
          zIndex: 55,
          backdropFilter: "blur(4px)",
        }}
        onClick={onClose}
      >
        {/* Modal card */}
        <div
          className="relative w-full max-w-md rounded-2xl border border-uf-border bg-uf-surface p-8 text-center shadow-2xl"
          style={{ animation: "modal-in 0.3s cubic-bezier(0.34,1.56,0.64,1)" }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute right-4 top-4 text-uf-muted hover:text-uf-text transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          {/* Emoji */}
          <div className="text-6xl mb-4 select-none">🎉</div>

          {/* Title */}
          <p className="text-uf-muted text-sm mb-2">You just recovered</p>

          {/* Amount */}
          <div
            className="text-5xl font-bold text-uf-success my-3 leading-none"
            style={{ animation: "pulse-glow 2s ease-in-out infinite" }}
          >
            {data.amount}{" "}
            <span className="text-3xl">{data.asset}</span>
          </div>

          {/* Protocol */}
          <p className="text-uf-muted text-sm mb-8">from {data.protocol}</p>

          {/* Share on X */}
          <a
            href={tweetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2.5 w-full rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white hover:bg-zinc-800 transition-colors mb-3"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            Share on X
          </a>

          {/* Etherscan */}
          {data.txHash && (
            <a
              href={`https://etherscan.io/tx/${data.txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-uf-muted hover:text-uf-link transition-colors"
            >
              View transaction on Etherscan →
            </a>
          )}
        </div>
      </div>
    </>
  );
}
