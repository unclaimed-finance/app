import { describe, it, expect } from "vitest";
import { type Address } from "viem";
import { claimRoutes, buildEnsDeedsTxs } from "./claim-routes";
import { ROUTER_ADDRESS } from "@/lib/contracts";

const USER = "0x1234567890abcdef1234567890abcdef12345678" as Address;
const REFERRER = "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd" as Address;

describe("claimRoutes", () => {
  it("has all expected protocols", () => {
    expect(claimRoutes["sai"]).toBeDefined();
    expect(claimRoutes["csai"]).toBeDefined();
    expect(claimRoutes["ethfinex-sai"]).toBeDefined();
    expect(claimRoutes["etherdelta-eth"]).toBeDefined();
    expect(claimRoutes["etherdelta-bnb"]).toBeDefined();
    expect(claimRoutes["kinto"]).toBeDefined();
    expect(claimRoutes["rari-refund"]).toBeDefined();
  });

  it("has 8 aave-v1 tokens", () => {
    const aaveRoutes = Object.keys(claimRoutes).filter((k) => k.startsWith("aave-v1-"));
    expect(aaveRoutes).toHaveLength(8);
  });

  it("has 41 babylon gardens", () => {
    const gardenRoutes = Object.keys(claimRoutes).filter((k) => k.startsWith("babylon-garden-"));
    expect(gardenRoutes).toHaveLength(41);
  });

  it("total route count = 7 + 8 + 41 = 56", () => {
    expect(Object.keys(claimRoutes)).toHaveLength(56);
  });
});

describe("claimRoutes check config", () => {
  it("SAI uses ERC20 balanceOf check", () => {
    const route = claimRoutes["sai"];
    expect(route.checkFunctionName).toBe("balanceOf");
    expect(route.checkArgs(USER)).toEqual([USER]);
  });

  it("EtherDelta ETH uses tokens(address,address) check", () => {
    const route = claimRoutes["etherdelta-eth"];
    expect(route.checkFunctionName).toBe("tokens");
    const args = route.checkArgs(USER);
    expect(args).toHaveLength(2);
    expect(args[1]).toBe(USER);
  });

  it("Kinto uses userInfos with parseCheckResult", () => {
    const route = claimRoutes["kinto"];
    expect(route.checkFunctionName).toBe("userInfos");
    expect(route.parseCheckResult).toBeDefined();

    // Not claimed → returns amount
    expect(route.parseCheckResult!([100n, false])).toBe(100n);
    // Claimed → returns 0
    expect(route.parseCheckResult!([100n, true])).toBe(0n);
  });

  it("Rari uses daiReimbursementAmount", () => {
    const route = claimRoutes["rari-refund"];
    expect(route.checkFunctionName).toBe("daiReimbursementAmount");
  });

  it("Aave V1 tokens use ERC20 balanceOf", () => {
    const route = claimRoutes["aave-v1-dai"];
    expect(route.checkFunctionName).toBe("balanceOf");
  });

  it("Babylon gardens use ERC20 balanceOf", () => {
    const gardenId = Object.keys(claimRoutes).find((k) => k.startsWith("babylon-garden-"))!;
    const route = claimRoutes[gardenId];
    expect(route.checkFunctionName).toBe("balanceOf");
  });
});

describe("buildTxs", () => {
  it("SAI: approve + router claim (2 txs)", () => {
    const route = claimRoutes["sai"];
    const txs = route.buildTxs(1000n, USER, REFERRER);
    expect(txs).toHaveLength(2);
    expect(txs[0].approveCheck).toBeDefined();
    expect(txs[0].approveCheck!.spender).toBe(ROUTER_ADDRESS);
    expect(txs[1].to).toBe(ROUTER_ADDRESS);
  });

  it("cSAI: approve + router claim (2 txs)", () => {
    const route = claimRoutes["csai"];
    const txs = route.buildTxs(1000n, USER);
    expect(txs).toHaveLength(2);
  });

  it("Ethfinex: withdraw + approve + router claim (3 txs)", () => {
    const route = claimRoutes["ethfinex-sai"];
    const txs = route.buildTxs(1000n, USER);
    expect(txs).toHaveLength(3);
    // First tx is direct WrapperLock withdraw, not Router
    expect(txs[0].to).not.toBe(ROUTER_ADDRESS);
    expect(txs[0].label).toContain("Withdraw");
  });

  it("EtherDelta ETH: single direct tx", () => {
    const route = claimRoutes["etherdelta-eth"];
    expect(route.mode).toBe("direct");
    const txs = route.buildTxs(1000n, USER);
    expect(txs).toHaveLength(1);
    expect(txs[0].to).not.toBe(ROUTER_ADDRESS);
  });

  it("Kinto: single direct tx", () => {
    const route = claimRoutes["kinto"];
    expect(route.mode).toBe("direct");
    const txs = route.buildTxs(0n, USER);
    expect(txs).toHaveLength(1);
  });

  it("Aave V1 DAI: approve + router claim with encoded aToken", () => {
    const route = claimRoutes["aave-v1-dai"];
    const txs = route.buildTxs(5000n, USER, REFERRER);
    expect(txs).toHaveLength(2);
    expect(txs[1].to).toBe(ROUTER_ADDRESS);
    // Data should contain encoded aToken address
    expect(txs[1].data.length).toBeGreaterThan(10);
  });

  it("Babylon garden: approve + router claim with encoded garden address", () => {
    const gardenId = Object.keys(claimRoutes).find((k) => k.startsWith("babylon-garden-"))!;
    const route = claimRoutes[gardenId];
    const txs = route.buildTxs(1000n, USER);
    expect(txs).toHaveLength(2);
    expect(txs[1].to).toBe(ROUTER_ADDRESS);
  });

  it("all txs have non-empty data", () => {
    for (const route of Object.values(claimRoutes)) {
      const txs = route.buildTxs(1000n, USER);
      for (const tx of txs) {
        expect(tx.data.length).toBeGreaterThan(2); // at least "0x" + selector
        expect(tx.data.startsWith("0x")).toBe(true);
      }
    }
  });

  it("claimer routes always target Router in last tx", () => {
    for (const route of Object.values(claimRoutes)) {
      if (route.mode !== "claimer") continue;
      const txs = route.buildTxs(1000n, USER);
      const lastTx = txs[txs.length - 1];
      expect(lastTx.to).toBe(ROUTER_ADDRESS);
    }
  });
});

describe("buildEnsDeedsTxs", () => {
  it("builds one tx per deed with hash", () => {
    const deeds = [
      { deed_address: "0x1", balance_wei: "1000", balance_eth: 0.001, hash: "0x0000000000000000000000000000000000000000000000000000000000abc123" },
      { deed_address: "0x2", balance_wei: "2000", balance_eth: 0.002, hash: null },
      { deed_address: "0x3", balance_wei: "3000", balance_eth: 0.003, hash: "0x0000000000000000000000000000000000000000000000000000000000def456" },
    ];

    const txs = buildEnsDeedsTxs(deeds);
    expect(txs).toHaveLength(2); // null hash filtered out
    expect(txs[0].label).toContain("0.0010");
    expect(txs[1].label).toContain("0.0030");
  });

  it("returns empty for no deeds", () => {
    expect(buildEnsDeedsTxs([])).toHaveLength(0);
  });

  it("returns empty when all hashes are null", () => {
    const deeds = [
      { deed_address: "0x1", balance_wei: "1000", balance_eth: 0.001, hash: null },
    ];
    expect(buildEnsDeedsTxs(deeds)).toHaveLength(0);
  });
});
