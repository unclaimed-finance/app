import { type Address, getAddress } from "viem";

// ─── Router address (update after deployment) ──────────────────
export const ROUTER_ADDRESS = getAddress(
  process.env.NEXT_PUBLIC_ROUTER_ADDRESS || "0x0000000000000000000000000000000000000001",
);

// ─── Plugin addresses (update after deployment) ────────────────
export const PLUGINS = {
  sai: "0x0000000000000000000000000000000000000010" as Address,
  csai: "0x0000000000000000000000000000000000000011" as Address,
  aaveV1: "0x0000000000000000000000000000000000000012" as Address,
  babylon: "0x0000000000000000000000000000000000000013" as Address,
} as const;
