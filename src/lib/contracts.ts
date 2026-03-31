import { getAddress } from "viem";

// ─── Router address (update after deployment) ──────────────────
export const ROUTER_ADDRESS = getAddress("0x328d1bf99c416DFc1fD148E2dC04b4906a6650Bd");

// ─── Plugin addresses (update after deployment) ────────────────
export const PLUGINS = {
  sai: getAddress("0x697B254FFB794Fc58565997bb5f3bda66C1Fe8cb"),
  csai: getAddress("0xa42CaF2D3AE3215c1C7D1b92eAdeB577d2BF722D"),
  aaveV1: getAddress("0xC1a9ef0AaD03F3233F602c7a5a9Bd584Ca3a1771"),
  babylon: getAddress("0xe9925f9cCc0EA2BE2CF530e523782E800DCeEb90"),
} as const;
