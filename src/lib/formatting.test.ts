import { describe, it, expect } from "vitest";
import { formatTokenAmount, truncateAddress } from "./formatting";

describe("formatTokenAmount", () => {
  it("formats 18-decimal token", () => {
    expect(formatTokenAmount(1_500_000_000_000_000_000n, 18)).toBe("1.5");
  });

  it("formats whole numbers without decimals", () => {
    expect(formatTokenAmount(5_000_000_000_000_000_000n, 18)).toBe("5");
  });

  it("formats 6-decimal token (USDC)", () => {
    expect(formatTokenAmount(1_234_567n, 6)).toBe("1.2345");
  });

  it("formats zero", () => {
    expect(formatTokenAmount(0n, 18)).toBe("0");
  });

  it("formats small amounts with leading zeros", () => {
    expect(formatTokenAmount(1_000_000_000_000_000n, 18)).toBe("0.001");
  });

  it("respects displayDecimals", () => {
    expect(formatTokenAmount(1_234_567_890_000_000_000n, 18, 2)).toBe("1.23");
  });

  it("formats large amounts", () => {
    expect(formatTokenAmount(130_823_000_000_000_000_000_000n, 18)).toBe("130823");
  });
});

describe("truncateAddress", () => {
  it("truncates standard address", () => {
    expect(truncateAddress("0x1234567890abcdef1234567890abcdef12345678")).toBe(
      "0x1234...5678",
    );
  });
});
