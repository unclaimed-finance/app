import { describe, it, expect } from "vitest";
import { isAddress } from "viem";
import { ROUTER_ADDRESS, PLUGINS } from "./contracts";

describe("contract addresses", () => {
  it("ROUTER_ADDRESS is valid address", () => {
    expect(isAddress(ROUTER_ADDRESS)).toBe(true);
  });

  it("all plugin addresses are valid", () => {
    for (const [name, addr] of Object.entries(PLUGINS)) {
      expect(isAddress(addr), `${name} should be valid address`).toBe(true);
    }
  });

  it("has expected plugins", () => {
    expect(PLUGINS.sai).toBeDefined();
    expect(PLUGINS.csai).toBeDefined();
    expect(PLUGINS.aaveV1).toBeDefined();
    expect(PLUGINS.babylon).toBeDefined();
  });
});
