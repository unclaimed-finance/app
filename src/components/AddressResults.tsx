"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { type Address } from "viem";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { projects } from "@/projects/registry";
import { truncateAddress } from "@/lib/formatting";
import { useCheckAll } from "@/hooks/useCheckAll";
import { useEnsDeeds } from "@/hooks/useEnsDeeds";

interface AddressSectionProps {
  address: Address;
  checkEnabled: boolean;
  showHeader: boolean;
  onLoadComplete?: (hasPositions: boolean) => void;
}

function AddressSection({ address, checkEnabled, showHeader, onLoadComplete }: AddressSectionProps) {
  const { data: positions, isLoading: isLoadingPositions } = useCheckAll(checkEnabled ? address : undefined);
  const { data: ensDeeds, isLoading: isLoadingDeeds } = useEnsDeeds(checkEnabled ? address : undefined);
  const { address: connectedAddress, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const notifiedRef = useRef(false);

  const isLoading = isLoadingPositions || isLoadingDeeds;
  const isWalletMatch = isConnected && connectedAddress?.toLowerCase() === address.toLowerCase();

  const handleConnect = useCallback(() => {
    if (isConnected) {
      disconnect();
    }
    setTimeout(() => {
      if (connectors.length > 0) {
        connect({ connector: connectors[0] });
      }
    }, isConnected ? 300 : 0);
  }, [isConnected, disconnect, connect, connectors]);

  const hasAnyPositions = useMemo(() => {
    const hasOnChain = positions && positions.length > 0;
    const hasDeeds = ensDeeds && ensDeeds.length > 0 && ensDeeds.some((d) => d.balance_eth > 0);
    return hasOnChain || hasDeeds;
  }, [positions, ensDeeds]);

  useEffect(() => {
    if (!isLoading && onLoadComplete && !notifiedRef.current) {
      onLoadComplete(!!hasAnyPositions);
      notifiedRef.current = true;
    }
  }, [isLoading, hasAnyPositions, onLoadComplete]);

  if (isLoading) return null;
  if (!hasAnyPositions) return null;

  return (
    <div className="space-y-4">
      {showHeader && (
        <div className="flex items-center gap-2 border-b border-uf-border pb-2">
          <div className="text-sm font-mono text-uf-muted">{truncateAddress(address)}</div>
          <button
            onClick={() => navigator.clipboard.writeText(address)}
            className="text-xs text-uf-link hover:text-uf-text transition-colors"
          >
            Copy
          </button>
          <div className="ml-auto">
            {isWalletMatch ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-uf-success/10 px-3 py-1 text-xs font-medium text-uf-success">
                <span className="h-1.5 w-1.5 rounded-full bg-uf-success" />
                Connected
              </span>
            ) : (
              <button
                onClick={handleConnect}
                className="rounded-lg bg-uf-link px-3 py-1 text-xs font-medium text-white transition-colors hover:brightness-110"
              >
                Connect this wallet
              </button>
            )}
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <project.Card
            key={project.meta.id}
            address={address}
            enabled={checkEnabled}
            chainId={project.meta.chainId}
          />
        ))}
      </div>
    </div>
  );
}

interface AddressResultsProps {
  addresses: Address[];
  checkEnabled: boolean;
}

export function AddressResults({ addresses, checkEnabled }: AddressResultsProps) {
  const [completedAddresses, setCompletedAddresses] = useState(new Set<string>());
  const [addressesWithPositions, setAddressesWithPositions] = useState(new Set<string>());

  const handleAddressLoad = useCallback((address: string, hasPositions: boolean) => {
    setCompletedAddresses((prev) => {
      if (prev.has(address)) return prev;
      const next = new Set(prev);
      next.add(address);
      return next;
    });
    if (hasPositions) {
      setAddressesWithPositions((prev) => {
        if (prev.has(address)) return prev;
        const next = new Set(prev);
        next.add(address);
        return next;
      });
    }
  }, []);

  const isLoading = completedAddresses.size < addresses.length;
  const hasResults = addressesWithPositions.size > 0;

  return (
    <>
      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-8">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-uf-primary border-t-transparent" />
          <span className="text-sm text-uf-muted">
            Scanning {addresses.length} address{addresses.length > 1 ? "es" : ""}…
          </span>
        </div>
      )}

      {!isLoading && !hasResults && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-4 text-6xl">🔍</div>
          <h3 className="mb-2 text-xl font-semibold text-uf-text">Nothing found… yet!</h3>
          <p className="text-uf-muted max-w-md">
            We couldn&apos;t find any unclaimed funds for{" "}
            {addresses.length > 1 ? "these addresses" : "this address"} right now.
            But we&apos;re constantly adding new protocols — check back soon!
          </p>
        </div>
      )}

      <div className={`space-y-8 ${isLoading || !hasResults ? "hidden" : ""}`}>
        {addresses.map((addr) => (
          <AddressSection
            key={addr}
            address={addr}
            checkEnabled={checkEnabled}
            showHeader={addresses.length > 1}
            onLoadComplete={(hasPositions) => handleAddressLoad(addr, hasPositions)}
          />
        ))}
      </div>
    </>
  );
}
