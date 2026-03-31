"use client";

import { useQuery } from "@tanstack/react-query";
import { type Address } from "viem";
import { usePublicClient } from "wagmi";
import { claimRoutes } from "@/config/claim-routes";

export interface OnChainPosition {
  protocolId: string;
  balance: bigint;
  decimals: number;
}

/**
 * Multicall balanceOf for all protocols in one RPC call.
 * Replaces the old useApiCheck + Registry contract approach.
 */
export function useCheckAll(address: Address | undefined) {
  const publicClient = usePublicClient();

  const routes = Object.values(claimRoutes);

  return useQuery<OnChainPosition[]>({
    queryKey: ["checkAll", address?.toLowerCase()],
    queryFn: async () => {
      if (!publicClient || !address) return [];

      // Build multicall for all protocols
      const contracts = routes.map((route) => ({
        address: route.checkTarget,
        abi: route.checkAbi,
        functionName: route.checkFunctionName,
        args: route.checkArgs(address),
      }));

      const results = await publicClient.multicall({ contracts });

      const positions: OnChainPosition[] = [];

      for (let i = 0; i < routes.length; i++) {
        const result = results[i];
        if (result.status !== "success") continue;

        const balance = routes[i].parseCheckResult
          ? routes[i].parseCheckResult!(result.result)
          : (result.result as bigint);

        if (balance > 0n) {
          positions.push({
            protocolId: routes[i].protocolId,
            balance,
            decimals: routes[i].outputDecimals,
          });
        }
      }

      return positions;
    },
    enabled: !!address && !!publicClient,
    staleTime: 30_000,
    retry: 1,
  });
}
