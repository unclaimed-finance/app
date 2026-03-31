# Unclaimed Finance — App

## Overview

Next.js frontend for recovering stuck funds from deprecated DeFi protocols. No backend — balance checks via multicall, claims via on-chain Router contract.

User flow: search address → see unclaimed balances → approve Router → executor bot claims on their behalf.

## Supported Protocols

**Via Router (fee-bearing):** SAI, cSAI, Ethfinex SAI, Aave V1 (8 tokens), Babylon Gardens (41 gardens)
**Direct claim (no fee):** EtherDelta (ETH + BNB), Kinto, Rari, ENS Deeds

## Tech Stack

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Tailwind CSS v4** (`@theme inline` syntax in globals.css)
- **wagmi v3 + viem** for Ethereum interaction
- **@tanstack/react-query** for caching
- **Wallet**: injected only (MetaMask/browser extensions)
- **RPC**: Public fallback RPCs (no API keys)
- **Deploy**: Vercel

## Commands

```bash
npm run dev          # Dev server (port 3000)
npm run build        # Production build
npm run lint         # ESLint
npm run test         # Vitest unit tests (33 tests)
npm run test:watch   # Watch mode
```

## Architecture

```
Search address → multicall balanceOf for 56 protocols → show cards with balances
                                                         ↓
User clicks Claim → approve Router (one tx) → executor bot calls Router.claim()
                                                         ↓
Direct protocols → user calls target contract directly (one tx)
```

### Balance Checking

`useCheckAll` hook builds one multicall with all 56 protocol checks. Each route in `claim-routes.ts` defines `checkTarget`, `checkAbi`, `checkFunctionName`, `checkArgs`. Results filtered to balance > 0.

ENS Deeds checked separately via static JSON (`public/deeds/{prefix}.json`, 256 sharded files).

### Claim Execution

Two modes defined in `claim-routes.ts`:
- **claimer**: approve Router → `Router.claim(plugin, user, referrer, data)` — Router takes fee
- **direct**: user calls target contract directly (EtherDelta withdraw, Kinto acceptAndClaim, etc.)

`ClaimDialog` receives `ClaimTx[]` and executes them sequentially via `useSendTransaction`.

## File Structure

```
src/
├── app/
│   ├── layout.tsx, page.tsx     # Main layout + page
│   ├── providers.tsx            # WagmiProvider + QueryClient
│   ├── globals.css              # Tailwind v4 @theme with uf-* tokens
│   ├── share/[address]/page.tsx # Post-claim sharing page
│   └── api/og/route.tsx         # OG image generation
├── components/
│   ├── GenericCard.tsx          # Protocol card — balance + claim dialog
│   ├── ClaimDialog.tsx          # Step-by-step claim modal
│   ├── AddressResults.tsx       # Results grid per address
│   ├── ActionButton.tsx         # Tx button states
│   ├── ConnectWallet.tsx        # Injected wallet connect
│   └── ...
├── config/
│   ├── wagmi.ts                 # Mainnet, injected, fallback RPCs
│   └── claim-routes.ts         # All 56 protocols: check config + buildTxs()
├── hooks/
│   ├── useCheckAll.ts           # Multicall balance check (React Query)
│   ├── useEnsDeeds.ts           # Static JSON deed lookup
│   └── useReferrer.ts           # ?ref=0x... URL param → localStorage
├── projects/
│   ├── types.ts                 # ProjectModule, ProjectMeta
│   └── registry.ts             # All projects with Card factories
└── lib/
    ├── contracts.ts             # Router + plugin addresses
    ├── abis.ts                  # ERC20 ABI
    ├── formatting.ts            # formatTokenAmount, truncateAddress
    └── utils.ts                 # cn() helper
```

## Key Files

- **claim-routes.ts** — single source of truth for all protocols. Defines check config (how to read balance) and buildTxs (how to claim). Replaces 13 old claim config files.
- **contracts.ts** — Router and plugin addresses (update after contract deployment)
- **useCheckAll.ts** — one multicall, all 56 protocols, returns only non-zero positions

## Adding a New Protocol

1. Add route to `src/config/claim-routes.ts` (check config + buildTxs)
2. Add project to `src/projects/registry.ts`

## Design System

Dark finance theme. Color tokens with `uf-*` prefix in globals.css:
- `uf-bg`: #0A0C1A — `uf-surface`: #111327 — `uf-border`: #1E2245
- `uf-primary`: #3B82F6 — `uf-accent`: #F59E0B — `uf-success`: #22C55E
- `uf-text`: #F1F5F9 — `uf-muted`: #64748B

## Environment Variables

```bash
NEXT_PUBLIC_ROUTER_ADDRESS=0x...  # UnclaimedRouter proxy address
```

## Conventions

- All components are `"use client"` (wagmi hooks require client-side)
- BigInt for all token amounts (ES2020 target)
- `getAddress()` from viem for all hardcoded addresses
- Show only items with balance > 0
- Display amounts in native token (not USD)
