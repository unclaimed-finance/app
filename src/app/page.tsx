"use client";

import { useState, useCallback, useMemo } from "react";
import { isAddress, getAddress, type Address } from "viem";
import { useAccount } from "wagmi";

import { AddressSearch } from "@/components/AddressSearch";
import { ConnectWallet } from "@/components/ConnectWallet";
import { AddressResults } from "@/components/AddressResults";
import { MockClaimCard } from "@/components/MockClaimCard";

export default function Home() {
  const { address: connectedAddress } = useAccount();
  const [inputAddress, setInputAddress] = useState("");
  const [checkEnabled, setCheckEnabled] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  // Parse and validate all addresses from input
  const targetAddresses = useMemo(() => {
    if (!inputAddress.trim()) return [];

    const parts = inputAddress
      .split(/[\s,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const validAddresses: Address[] = [];
    parts.forEach((addr) => {
      if (isAddress(addr)) {
        validAddresses.push(getAddress(addr));
      }
    });

    return validAddresses;
  }, [inputAddress]);

  const handleCheck = useCallback(() => {
    if (targetAddresses.length > 0) {
      setCheckEnabled(true);
      setIsChecking(true);
      setTimeout(() => setIsChecking(false), 500);
    }
  }, [targetAddresses]);

  const handleAddressChange = useCallback((value: string) => {
    setInputAddress(value);
    setCheckEnabled(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-uf-border">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-bold">
            <span className="mr-1.5">🔓</span>
            <span className="text-uf-primary">Unclaimed</span>{" "}
            <span className="text-uf-text">Finance</span>
          </h1>
          <ConnectWallet />
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 px-4 py-8">
        <div className="w-full mx-auto max-w-4xl">
          {/* Hero */}
          <div className="mb-8 text-center space-y-3">
            <h2 className="text-3xl font-bold text-uf-text uppercase tracking-tight">
              Discover your forgotten crypto
            </h2>
            <p className="text-lg text-uf-muted leading-relaxed">
              Over <span className="font-semibold text-uf-accent">400,000 users</span> have left behind{" "}
              <span className="font-semibold text-uf-accent">$100M+</span> in abandoned protocols
            </p>
          </div>

          {/* Search */}
          <div className="mb-8">
            <AddressSearch
              value={inputAddress}
              onChange={handleAddressChange}
              onCheck={handleCheck}
              isLoading={isChecking}
              connectedAddress={connectedAddress}
            />
          </div>

          {/* Results Grid */}
          {checkEnabled && targetAddresses.length > 0 && (
            <AddressResults
              addresses={targetAddresses}
              checkEnabled={checkEnabled}
            />
          )}

          {/* DEV: mock card to test claim success flow */}
          {process.env.NODE_ENV === "development" && (
            <div className="mt-8 max-w-sm">
              <MockClaimCard />
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-uf-border py-4 px-4 text-center text-sm text-uf-muted space-y-1">
        <div>
          Donate:{" "}
          <a
            href="https://etherscan.io/address/0x1B75525aCD9C5E9E93b4AAD0E596E464e86FF5aF"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-uf-link hover:underline"
          >
            0x1B75...5aF
          </a>
        </div>
        <div>
          <a
            href="https://t.me/unclaimedfinance"
            target="_blank"
            rel="noopener noreferrer"
            className="text-uf-link hover:underline"
          >
            Telegram
          </a>
        </div>
        <div>v{process.env.NEXT_PUBLIC_APP_VERSION}</div>
      </footer>
    </div>
  );
}
