"use client";

import { useQuery } from "@tanstack/react-query";
import { type Address } from "viem";

export interface EnsDeed {
  deed_address: string;
  balance_wei: string;
  balance_eth: number;
  hash: string | null;
}

/**
 * Loads ENS deed data from static sharded JSON files.
 * Files are in public/deeds/{prefix}.json where prefix = first byte of address (00-ff).
 * Data is frozen (ENS v1 deeds never change).
 */
export function useEnsDeeds(address: Address | undefined) {
  return useQuery<EnsDeed[]>({
    queryKey: ["ens-deeds", address?.toLowerCase()],
    queryFn: async () => {
      if (!address) return [];

      const prefix = address.slice(2, 4).toLowerCase();
      const res = await fetch(`/deeds/${prefix}.json`);
      if (!res.ok) return [];

      const data: Record<string, EnsDeed[]> = await res.json();
      return data[address.toLowerCase()] ?? [];
    },
    enabled: !!address,
    staleTime: Infinity, // Never refetch — data is static
    retry: false,
  });
}
