"use client";

import { useState } from "react";
import { type Address } from "viem";
import { useCheckAll } from "@/hooks/useCheckAll";
import { useEnsDeeds } from "@/hooks/useEnsDeeds";
import { claimRoutes, buildEnsDeedsTxs } from "@/config/claim-routes";
import { formatTokenAmount, truncateAddress } from "@/lib/formatting";
import { useGardenMeta } from "@/hooks/useGardenMeta";
import { useAccount, useSwitchChain } from "wagmi";
import { ConnectWallet } from "./ConnectWallet";
import { ClaimDialog } from "./ClaimDialog";
import { useReferrer } from "@/hooks/useReferrer";

// ─── Factory helpers ─────────────────────────────────────────

type CardProps = { address: Address; enabled: boolean; chainId: number };

/** Creates a card component for a single protocol */
export function createProtocolCard(protocolId: string) {
  return function ProtocolCard(props: CardProps) {
    return <GenericCard protocolId={protocolId} {...props} />;
  };
}

/** Creates a card component that renders multiple protocols */
export function createMultiProtocolCard(protocolIds: string[]) {
  return function MultiProtocolCard(props: CardProps) {
    return (
      <>
        {protocolIds.map((id) => (
          <GenericCard key={id} protocolId={id} {...props} />
        ))}
      </>
    );
  };
}

// ─── GenericCard ──────────────────────────────────────────────

export interface GenericCardProps {
  protocolId: string;
  address: Address;
  enabled: boolean;
  chainId: number;
}

export function GenericCard({
  protocolId,
  address,
  enabled,
  chainId,
}: GenericCardProps) {
  const route = claimRoutes[protocolId];

  // ALL HOOKS FIRST — before any early returns
  const { data: positions, isLoading, isError } = useCheckAll(enabled ? address : undefined);
  const { data: ensDeeds } = useEnsDeeds(protocolId === "ens-deeds" ? address : undefined);
  const { isConnected, address: userAddress, chainId: currentChainId } = useAccount();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const referrer = useReferrer();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Garden metadata — only fetch if this is a babylon garden with balance > 0
  const isGarden = protocolId.startsWith("babylon-garden-");
  const gardenAddress = isGarden ? (protocolId.replace("babylon-garden-", "") as `0x${string}`) : undefined;
  const hasBalance = positions?.some((p) => p.protocolId === protocolId && p.balance > 0n);
  const { data: gardenMeta } = useGardenMeta(hasBalance ? gardenAddress : undefined);

  // Early returns after hooks
  if (!enabled || !route) return null;
  if (isLoading) return null;
  if (isError) return null;

  // Find position from on-chain data
  const position = positions?.find((p) => p.protocolId === protocolId);

  // ENS Deeds special case: position comes from static JSON, not registry
  if (protocolId === "ens-deeds") {
    if (!ensDeeds || ensDeeds.length === 0) return null;

    const totalEth = ensDeeds.reduce((sum, d) => sum + d.balance_eth, 0);
    if (totalEth === 0) return null;

    const txs = buildEnsDeedsTxs(ensDeeds);
    if (txs.length === 0) return null;

    return (
      <>
        <CardUI
          name="ENS Old Deeds"
          amount={BigInt(Math.floor(totalEth * 1e18))}
          decimals={18}
          symbol="ETH"
          address={address}
          userAddress={userAddress}
          chainId={chainId}
          currentChainId={currentChainId}
          isConnected={isConnected}
          isSwitching={isSwitching}
          onSwitchChain={() => switchChain({ chainId })}
          onClaim={() => setIsDialogOpen(true)}
        />
        <ClaimDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          protocolName="ENS Old Deeds"
          txs={txs}
          chainId={chainId}
        />
      </>
    );
  }

  // Standard protocol flow
  if (!position || position.balance === 0n) return null;

  const txs = route.buildTxs(position.balance, userAddress ?? address, referrer);
  const displayAmount = route.computeOutput
    ? route.computeOutput(position.balance)
    : position.balance;

  const displayName = gardenMeta?.name ?? route.name;
  const displaySymbol = gardenMeta?.reserveSymbol ?? route.outputSymbol;

  return (
    <>
      <CardUI
        name={displayName}
        amount={displayAmount}
        decimals={route.outputDecimals}
        symbol={displaySymbol}
        address={address}
        userAddress={userAddress}
        chainId={chainId}
        currentChainId={currentChainId}
        isConnected={isConnected}
        isSwitching={isSwitching}
        onSwitchChain={() => switchChain({ chainId })}
        onClaim={() => setIsDialogOpen(true)}
      />
      <ClaimDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        protocolName={displayName}
        txs={txs}
        chainId={chainId}
      />
    </>
  );
}

// ─── CardUI (presentation) ───────────────────────────────────

function CardUI({
  name,
  amount,
  decimals,
  symbol,
  address,
  userAddress,
  chainId,
  currentChainId,
  isConnected,
  isSwitching,
  onSwitchChain,
  onClaim,
}: {
  name: string;
  amount: bigint;
  decimals: number;
  symbol: string;
  address: Address;
  userAddress: Address | undefined;
  chainId: number;
  currentChainId: number | undefined;
  isConnected: boolean;
  isSwitching: boolean;
  onSwitchChain: () => void;
  onClaim: () => void;
}) {
  return (
    <div className="rounded-xl border border-uf-success/30 bg-uf-surface p-6">
      <div className="flex flex-col items-center text-center space-y-4">
        <h3 className="text-base font-semibold text-uf-text">{name}</h3>
        <div>
          <p className="text-2xl font-bold text-uf-accent">
            {formatTokenAmount(amount, decimals)}{" "}
            <span className="text-lg font-semibold text-uf-muted">{symbol}</span>
          </p>
        </div>

        {!isConnected ? (
          <div className="w-full"><ConnectWallet /></div>
        ) : userAddress?.toLowerCase() !== address.toLowerCase() ? (
          <div className="w-full rounded-lg border border-uf-border bg-uf-bg px-4 py-2.5 text-center text-xs text-uf-muted">
            Connect wallet {truncateAddress(address)} to claim
          </div>
        ) : currentChainId !== chainId ? (
          <button
            onClick={onSwitchChain}
            disabled={isSwitching}
            className="w-full rounded-lg bg-uf-primary px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-uf-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSwitching ? "Switching..." : "Switch Network"}
          </button>
        ) : (
          <button
            onClick={onClaim}
            className="w-full rounded-lg bg-uf-success px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-uf-success/90"
          >
            Claim
          </button>
        )}
      </div>
    </div>
  );
}
