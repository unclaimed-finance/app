"use client";

import { useMemo } from "react";
import { type Address, isAddress } from "viem";

const STORAGE_KEY = "unclaimed_referrer";

function readReferrer(): Address | undefined {
  if (typeof window === "undefined") return undefined;

  // Check URL param first
  const params = new URLSearchParams(window.location.search);
  const ref = params.get("ref");
  if (ref && isAddress(ref)) {
    localStorage.setItem(STORAGE_KEY, ref);
    return ref as Address;
  }

  // Fall back to stored referrer
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && isAddress(stored)) {
    return stored as Address;
  }

  return undefined;
}

/**
 * Reads ?ref=0x... from URL, persists to localStorage.
 * Returns the referrer address or undefined.
 */
export function useReferrer(): Address | undefined {
  return useMemo(() => readReferrer(), []);
}
