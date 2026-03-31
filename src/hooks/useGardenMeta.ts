"use client";

import { useQuery } from "@tanstack/react-query";
import { type Address, erc20Abi } from "viem";
import { usePublicClient } from "wagmi";

const GARDEN_ABI = [
  { inputs: [], name: "name", outputs: [{ type: "string" }], stateMutability: "view", type: "function" },
  { inputs: [], name: "reserveAsset", outputs: [{ type: "address" }], stateMutability: "view", type: "function" },
] as const;

export interface GardenMeta {
  name: string;
  reserveSymbol: string;
}

/**
 * Fetches garden name + reserve asset symbol for a given garden address.
 * Only call when user has balance > 0 in this garden.
 */
export function useGardenMeta(gardenAddress: Address | undefined) {
  const publicClient = usePublicClient();

  return useQuery<GardenMeta | null>({
    queryKey: ["gardenMeta", gardenAddress],
    queryFn: async () => {
      if (!publicClient || !gardenAddress) return null;

      const [nameResult, reserveResult] = await publicClient.multicall({
        contracts: [
          { address: gardenAddress, abi: GARDEN_ABI, functionName: "name" },
          { address: gardenAddress, abi: GARDEN_ABI, functionName: "reserveAsset" },
        ],
      });

      if (nameResult.status !== "success" || reserveResult.status !== "success") return null;

      const gardenName = nameResult.result as string;
      const reserveAddress = reserveResult.result as Address;

      // Get reserve token symbol
      const symbolResult = await publicClient.readContract({
        address: reserveAddress,
        abi: erc20Abi,
        functionName: "symbol",
      });

      return {
        name: gardenName,
        reserveSymbol: symbolResult as string,
      };
    },
    enabled: !!gardenAddress && !!publicClient,
    staleTime: Infinity, // Garden metadata never changes
  });
}
