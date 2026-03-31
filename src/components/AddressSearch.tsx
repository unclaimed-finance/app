"use client";

import { useState, useCallback, useMemo, useRef, KeyboardEvent } from "react";
import { isAddress } from "viem";
import { Search, X } from "lucide-react";

interface AddressSearchProps {
  value: string;
  onChange: (value: string) => void;
  onCheck: () => void;
  isLoading: boolean;
  connectedAddress?: string;
}

function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function AddressSearch({
  value,
  onChange,
  onCheck,
  isLoading,
  connectedAddress,
}: AddressSearchProps) {
  const [inputValue, setInputValue] = useState("");
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Parse addresses from the stored value (comma-separated)
  const addresses = useMemo(() => {
    if (!value.trim()) return [];
    return value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [value]);

  // Validate addresses
  const validation = useMemo(() => {
    const valid: string[] = [];
    const invalid: string[] = [];

    addresses.forEach((addr) => {
      if (isAddress(addr)) {
        valid.push(addr);
      } else {
        invalid.push(addr);
      }
    });

    return { valid, invalid, total: addresses.length };
  }, [addresses]);

  const canCheck = validation.valid.length > 0 && !isLoading;

  const addAddress = useCallback((addr: string) => {
    const trimmed = addr.trim();
    if (!trimmed) return;

    // Don't add duplicates
    if (addresses.includes(trimmed)) {
      setInputValue("");
      return;
    }

    const newAddresses = [...addresses, trimmed];
    onChange(newAddresses.join(","));
    setInputValue("");
    setTouched(true);
  }, [addresses, onChange]);

  const removeAddress = useCallback((index: number) => {
    const newAddresses = addresses.filter((_, i) => i !== index);
    onChange(newAddresses.join(","));
  }, [addresses, onChange]);

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Enter or comma - add address
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addAddress(inputValue);
      return;
    }

    // Space - add if looks like address
    if (e.key === " " && inputValue.trim().startsWith("0x")) {
      e.preventDefault();
      addAddress(inputValue);
      return;
    }

    // Backspace on empty input - remove last address
    if (e.key === "Backspace" && !inputValue && addresses.length > 0) {
      removeAddress(addresses.length - 1);
      return;
    }

    // Enter on empty input with valid addresses - trigger check
    if (e.key === "Enter" && !inputValue && canCheck) {
      e.preventDefault();
      onCheck();
    }
  };

  const handleInputPaste = useCallback((e: React.ClipboardEvent) => {
    const pastedText = e.clipboardData.getData("text");

    // Parse pasted text into addresses
    const parts = pastedText
      .split(/[\s,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (parts.length >= 1) {
      e.preventDefault();
      // Add all pasted addresses (including single address)
      const newAddresses = [...addresses];
      parts.forEach((addr) => {
        if (!newAddresses.includes(addr)) {
          newAddresses.push(addr);
        }
      });
      onChange(newAddresses.join(","));
      setInputValue("");
      setTouched(true);
    }
  }, [addresses, onChange]);

  const handleUseWallet = useCallback(() => {
    if (connectedAddress && !addresses.includes(connectedAddress)) {
      const newAddresses = [...addresses, connectedAddress];
      onChange(newAddresses.join(","));
      setTouched(true);
    }
  }, [connectedAddress, addresses, onChange]);

  const hasInvalid = validation.invalid.length > 0;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-2">
      <div
        className={`flex flex-col rounded-2xl border bg-uf-surface transition-all
          focus-within:ring-2 focus-within:ring-uf-primary/50
          ${hasInvalid ? "border-uf-danger focus-within:ring-uf-danger/50" : "border-uf-border"}`}
      >
        {/* Address chips and input */}
        <div className="flex flex-wrap items-center gap-2 p-3 min-h-[60px]">
          <Search className="h-4 w-4 shrink-0 text-uf-muted" />

          {/* Address chips */}
          {addresses.map((addr, index) => {
            const isValidAddr = isAddress(addr);
            return (
              <div
                key={index}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-mono transition-colors ${
                  isValidAddr
                    ? "bg-uf-success/10 text-uf-success border border-uf-success/30"
                    : "bg-uf-danger/10 text-uf-danger border border-uf-danger/30"
                }`}
              >
                <span>{truncateAddress(addr)}</span>
                <button
                  onClick={() => removeAddress(index)}
                  className="hover:bg-white/10 rounded transition-colors p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          {/* Input field */}
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleInputKeyDown}
            onPaste={handleInputPaste}
            placeholder={addresses.length === 0 ? "Paste or enter addresses (0x...)" : ""}
            className="flex-1 min-w-[200px] bg-transparent text-sm font-mono
              placeholder:text-uf-muted focus:outline-none"
          />
        </div>

        {/* Footer with stats and button */}
        <div className="flex items-center justify-between border-t border-uf-border px-3 py-2">
          <div className="flex items-center gap-3 text-xs">
            {validation.total > 0 && (
              <>
                <span className="text-uf-success">
                  {validation.valid.length} valid
                </span>
                {validation.invalid.length > 0 && (
                  <span className="text-uf-danger">
                    {validation.invalid.length} invalid
                  </span>
                )}
              </>
            )}
            {connectedAddress && addresses.length === 0 && (
              <button
                onClick={handleUseWallet}
                className="text-uf-link hover:text-uf-text transition-colors"
              >
                Use Wallet
              </button>
            )}
          </div>

          <button
            onClick={onCheck}
            disabled={!canCheck}
            className="shrink-0 cursor-pointer rounded-xl bg-uf-primary px-6 py-2 text-sm
              font-semibold text-white transition-all hover:brightness-110
              disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading
              ? "Checking..."
              : `Check ${validation.valid.length > 0 ? `(${validation.valid.length})` : ""}`}
          </button>
        </div>
      </div>
      {hasInvalid && (
        <p className="text-center text-xs text-uf-danger">
          {validation.invalid.length} invalid address
          {validation.invalid.length > 1 ? "es" : ""} detected
        </p>
      )}
    </div>
  );
}
