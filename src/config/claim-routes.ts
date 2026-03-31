import { type Address, type Abi, getAddress, encodeFunctionData, encodeAbiParameters, erc20Abi } from "viem";
import { ROUTER_ADDRESS, PLUGINS } from "@/lib/contracts";
import { type EnsDeed } from "@/hooks/useEnsDeeds";

// ─── Types ─────────────────────────────────────────────────────

export interface ClaimTx {
  to: Address;
  data: `0x${string}`;
  value: bigint;
  label: string;
  confirmedLabel: string;
  approveCheck?: { token: Address; spender: Address; amount: bigint };
}

export interface ClaimRoute {
  protocolId: string;
  name: string;
  outputSymbol: string;
  outputDecimals: number;
  mode: "claimer" | "direct";

  // ─── Balance check config (for multicall) ───
  checkTarget: Address;
  checkAbi: Abi;
  checkFunctionName: string;
  checkArgs: (user: Address) => readonly unknown[];
  parseCheckResult?: (result: unknown) => bigint;

  // ─── Display ───
  inputDecimals: number;
  inputSymbol: string;
  /** Convert input balance to output amount for display. If not set, output = input (1:1). */
  computeOutput?: (inputBalance: bigint) => bigint;

  // ─── Claim tx builder ───
  buildTxs: (balance: bigint, userAddress: Address, referrer?: Address) => ClaimTx[];
}

// ─── Constants ─────────────────────────────────────────────────

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;
const ZERO_BYTES32 = "0x0000000000000000000000000000000000000000000000000000000000000000" as `0x${string}`;

const SAI = getAddress("0x89d24a6b4ccb1b6faa2625fe562bdd9a23260359");
const CSAI = getAddress("0xf5dce57282a584d2746faf1593d3121fcac444dc");
const WRAPPER_LOCK = getAddress("0xD9ebeBfDab08c643C5f2837632De920c70A56247");
const ETHERDELTA = getAddress("0x8d12A197cB00D4747a1fe03395095ce2A5CC6819");
const BNB = getAddress("0xB8c77482e45F1F44dE1745F52C74426C631bDD52");
const KINTO_LEFTOVER = getAddress("0x47A56a558892De88367108183Df913852617e77C");
const RARI_REFUND = getAddress("0x2c1270a714F650F68f80e83850d85d003082B456");
const ENS_REGISTRAR = getAddress("0x6090A6e47849629b7245Dfa1Ca21D94cd15878Ef");

// ─── ABI fragments ─────────────────────────────────────────────

const ERC20_APPROVE_ABI = [{ inputs: [{ name: "spender", type: "address" }, { name: "value", type: "uint256" }], name: "approve", outputs: [{ type: "bool" }], stateMutability: "nonpayable", type: "function" }] as const;
const WRAPPER_WITHDRAW_ABI = [{ inputs: [{ name: "_value", type: "uint256" }, { name: "v", type: "uint8" }, { name: "r", type: "bytes32" }, { name: "s", type: "bytes32" }, { name: "signatureValidUntilBlock", type: "uint256" }], name: "withdraw", outputs: [], stateMutability: "nonpayable", type: "function" }] as const;
const ETHERDELTA_WITHDRAW_ABI = [{ inputs: [{ name: "amount", type: "uint256" }], name: "withdraw", outputs: [], stateMutability: "nonpayable", type: "function" }] as const;
const ETHERDELTA_WITHDRAW_TOKEN_ABI = [{ inputs: [{ name: "token", type: "address" }, { name: "amount", type: "uint256" }], name: "withdrawToken", outputs: [], stateMutability: "nonpayable", type: "function" }] as const;
const ETHERDELTA_TOKENS_ABI = [{ inputs: [{ name: "token", type: "address" }, { name: "user", type: "address" }], name: "tokens", outputs: [{ type: "uint256" }], stateMutability: "view", type: "function" }] as const;
const KINTO_CLAIM_ABI = [{ inputs: [], name: "acceptAndClaim", outputs: [], stateMutability: "nonpayable", type: "function" }] as const;
const KINTO_CHECK_ABI = [{ inputs: [{ name: "user", type: "address" }], name: "userInfos", outputs: [{ name: "amount", type: "uint256" }, { name: "claimed", type: "bool" }], stateMutability: "view", type: "function" }] as const;
const RARI_CLAIM_ABI = [{ inputs: [], name: "claimReimbursement", outputs: [], stateMutability: "nonpayable", type: "function" }] as const;
const RARI_CHECK_ABI = [{ inputs: [{ name: "user", type: "address" }], name: "daiReimbursementAmount", outputs: [{ type: "uint256" }], stateMutability: "view", type: "function" }] as const;
const RELEASE_DEED_ABI = [{ inputs: [{ name: "_hash", type: "bytes32" }], name: "releaseDeed", outputs: [], stateMutability: "nonpayable", type: "function" }] as const;

const ROUTER_CLAIM_ABI = [{ inputs: [{ name: "plugin", type: "address" }, { name: "user", type: "address" }, { name: "referrer", type: "address" }, { name: "data", type: "bytes" }], name: "claim", outputs: [], stateMutability: "nonpayable", type: "function" }] as const;

// ─── Helpers ───────────────────────────────────────────────────

/** Standard ERC20 balanceOf check config */
function erc20Check(token: Address) {
  return {
    checkTarget: token,
    checkAbi: erc20Abi as Abi,
    checkFunctionName: "balanceOf",
    checkArgs: (user: Address) => [user] as const,
  };
}

function routerApproveTx(token: Address, amount: bigint): ClaimTx {
  return {
    to: token,
    data: encodeFunctionData({ abi: ERC20_APPROVE_ABI, functionName: "approve", args: [ROUTER_ADDRESS, amount] }),
    value: 0n,
    label: "Approve",
    confirmedLabel: "Approved!",
    approveCheck: { token, spender: ROUTER_ADDRESS, amount },
  };
}

function routerClaimTx(plugin: Address, user: Address, referrer: Address, pluginData: `0x${string}`, label: string): ClaimTx {
  return {
    to: ROUTER_ADDRESS,
    data: encodeFunctionData({ abi: ROUTER_CLAIM_ABI, functionName: "claim", args: [plugin, user, referrer, pluginData] }),
    value: 0n,
    label,
    confirmedLabel: "Claimed!",
  };
}

// ─── Routes ────────────────────────────────────────────────────

const saiRoute: ClaimRoute = {
  protocolId: "sai",
  name: "SAI → WETH",
  inputDecimals: 18,
  inputSymbol: "SAI",
  outputSymbol: "WETH",
  outputDecimals: 18,
  computeOutput: (bal) => (bal * 5285n) / 1_000_000n,
  mode: "claimer",
  ...erc20Check(SAI),
  buildTxs: (balance, user, referrer) => [
    routerApproveTx(SAI, balance),
    routerClaimTx(PLUGINS.sai, user, referrer ?? ZERO_ADDRESS, "0x", "Redeem SAI → WETH"),
  ],
};

const CSAI_EXCHANGE_RATE = 214497546666949153814259148n; // from Compound
const csaiRoute: ClaimRoute = {
  protocolId: "csai",
  name: "cSAI → WETH",
  inputDecimals: 8,
  inputSymbol: "cSAI",
  outputSymbol: "WETH",
  outputDecimals: 18,
  computeOutput: (bal) => {
    const saiAmount = (bal * CSAI_EXCHANGE_RATE) / 10n ** 18n;
    return (saiAmount * 5285n) / 1_000_000n;
  },
  mode: "claimer",
  ...erc20Check(CSAI),
  buildTxs: (balance, user, referrer) => [
    routerApproveTx(CSAI, balance),
    routerClaimTx(PLUGINS.csai, user, referrer ?? ZERO_ADDRESS, "0x", "Redeem cSAI → WETH"),
  ],
};

const ethfinexRoute: ClaimRoute = {
  protocolId: "ethfinex-sai",
  name: "Ethfinex SAI → WETH",
  inputDecimals: 18,
  inputSymbol: "SAI",
  outputSymbol: "WETH",
  outputDecimals: 18,
  mode: "claimer",
  ...erc20Check(WRAPPER_LOCK), // WrapperLock is ERC20-like, balanceOf works
  buildTxs: (balance, user, referrer) => [
    // Step 1: withdraw from WrapperLock (user direct, msg.sender gated)
    {
      to: WRAPPER_LOCK,
      data: encodeFunctionData({ abi: WRAPPER_WITHDRAW_ABI, functionName: "withdraw", args: [balance, 0, ZERO_BYTES32, ZERO_BYTES32, 0n] }),
      value: 0n,
      label: "Withdraw SAI from Ethfinex",
      confirmedLabel: "Withdrawn!",
    },
    // Step 2-3: SAI → WETH through Router
    routerApproveTx(SAI, balance),
    routerClaimTx(PLUGINS.sai, user, referrer ?? ZERO_ADDRESS, "0x", "Redeem SAI → WETH"),
  ],
};

const etherdeltaEthRoute: ClaimRoute = {
  protocolId: "etherdelta-eth",
  name: "EtherDelta ETH",
  inputDecimals: 18,
  inputSymbol: "ETH",
  outputSymbol: "ETH",
  outputDecimals: 18,
  mode: "direct",
  checkTarget: ETHERDELTA,
  checkAbi: ETHERDELTA_TOKENS_ABI as unknown as Abi,
  checkFunctionName: "tokens",
  checkArgs: (user: Address) => [ZERO_ADDRESS, user] as const,
  buildTxs: (balance) => [{
    to: ETHERDELTA,
    data: encodeFunctionData({ abi: ETHERDELTA_WITHDRAW_ABI, functionName: "withdraw", args: [balance] }),
    value: 0n,
    label: "Withdraw ETH",
    confirmedLabel: "Withdrawn!",
  }],
};

const etherdeltaBnbRoute: ClaimRoute = {
  protocolId: "etherdelta-bnb",
  name: "EtherDelta BNB",
  inputDecimals: 18,
  inputSymbol: "BNB",
  outputSymbol: "BNB",
  outputDecimals: 18,
  mode: "direct",
  checkTarget: ETHERDELTA,
  checkAbi: ETHERDELTA_TOKENS_ABI as unknown as Abi,
  checkFunctionName: "tokens",
  checkArgs: (user: Address) => [BNB, user] as const,
  buildTxs: (balance) => [{
    to: ETHERDELTA,
    data: encodeFunctionData({ abi: ETHERDELTA_WITHDRAW_TOKEN_ABI, functionName: "withdrawToken", args: [BNB, balance] }),
    value: 0n,
    label: "Withdraw BNB",
    confirmedLabel: "Withdrawn!",
  }],
};

const kintoRoute: ClaimRoute = {
  protocolId: "kinto",
  name: "Kinto USDC",
  inputDecimals: 6,
  inputSymbol: "USDC",
  outputSymbol: "USDC",
  outputDecimals: 6,
  mode: "direct",
  checkTarget: KINTO_LEFTOVER,
  checkAbi: KINTO_CHECK_ABI as unknown as Abi,
  checkFunctionName: "userInfos",
  checkArgs: (user: Address) => [user] as const,
  parseCheckResult: (result: unknown) => {
    const [amount, claimed] = result as [bigint, boolean];
    return claimed ? 0n : amount;
  },
  buildTxs: () => [{
    to: KINTO_LEFTOVER,
    data: encodeFunctionData({ abi: KINTO_CLAIM_ABI, functionName: "acceptAndClaim" }),
    value: 0n,
    label: "Claim USDC",
    confirmedLabel: "Claimed!",
  }],
};

const rariRoute: ClaimRoute = {
  protocolId: "rari-refund",
  name: "Rari Reimbursement",
  inputDecimals: 18,
  inputSymbol: "DAI",
  outputSymbol: "DAI",
  outputDecimals: 18,
  mode: "direct",
  checkTarget: RARI_REFUND,
  checkAbi: RARI_CHECK_ABI as unknown as Abi,
  checkFunctionName: "daiReimbursementAmount",
  checkArgs: (user: Address) => [user] as const,
  buildTxs: () => [{
    to: RARI_REFUND,
    data: encodeFunctionData({ abi: RARI_CLAIM_ABI, functionName: "claimReimbursement" }),
    value: 0n,
    label: "Claim DAI",
    confirmedLabel: "Claimed!",
  }],
};

// ─── Aave V1 (8 tokens) ───────────────────────────────────────

const AAVE_V1_TOKENS: { id: string; name: string; address: Address; symbol: string; decimals: number }[] = [
  { id: "aave-v1-eth",  name: "aETH → ETH",   address: getAddress("0x3a3A65aAb0dd2A17E3F1947bA16138cd37d08c04"), symbol: "ETH",  decimals: 18 },
  { id: "aave-v1-dai",  name: "aDAI → DAI",   address: getAddress("0xfC1E690f61EFd961294b3e1Ce3313fBD8aa4f85d"), symbol: "DAI",  decimals: 18 },
  { id: "aave-v1-usdc", name: "aUSDC → USDC", address: getAddress("0x9bA00D6856a4eDF4665BcA2C2309936572473B7e"), symbol: "USDC", decimals: 6  },
  { id: "aave-v1-usdt", name: "aUSDT → USDT", address: getAddress("0x71fc860F7D3A592A4a98740e39dB31d25db65ae8"), symbol: "USDT", decimals: 6  },
  { id: "aave-v1-wbtc", name: "aWBTC → WBTC", address: getAddress("0xFC4B8ED459e00e5400be803A9BB3954234FD50e3"), symbol: "WBTC", decimals: 8  },
  { id: "aave-v1-link", name: "aLINK → LINK", address: getAddress("0xA64BD6C70Cb9051F6A9ba1F163Fdc07E0DfB5F84"), symbol: "LINK", decimals: 18 },
  { id: "aave-v1-mkr",  name: "aMKR → MKR",   address: getAddress("0x7deB5e830be29F91E298ba5FF1356BB7f8146998"), symbol: "MKR",  decimals: 18 },
  { id: "aave-v1-snx",  name: "aSNX → SNX",   address: getAddress("0x328C4c80BC7aCa0834Db37e6600A6c49E12Da4DE"), symbol: "SNX",  decimals: 18 },
];

const aaveV1Routes: ClaimRoute[] = AAVE_V1_TOKENS.map((t) => ({
  protocolId: t.id,
  name: t.name,
  inputDecimals: t.decimals,
  inputSymbol: `a${t.symbol}`,
  outputSymbol: t.symbol,
  outputDecimals: t.decimals,
  mode: "claimer" as const,
  ...erc20Check(t.address),
  buildTxs: (balance: bigint, user: Address, referrer?: Address) => [
    routerApproveTx(t.address, balance),
    routerClaimTx(
      PLUGINS.aaveV1, user, referrer ?? ZERO_ADDRESS,
      encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [t.address, balance]),
      `Redeem ${t.symbol}`,
    ),
  ],
}));

// ─── Babylon Gardens (41 gardens) ──────────────────────────────

const BABYLON_GARDEN_ADDRESSES: Address[] = [
  '0x055f3b13512817db9e3b43e88778c9d623bd7d22', '0x0a3ef75631fb7afa08fa2f1b9fc72ef72242ac4e',
  '0x13fc90e1d3374f046cd9a03fd52f99fb21a0d2dc', '0x1d50c4f18d7af4fce2ea93c7942aae6260788596',
  '0x1ec8c3369e166f40f13d296d357ef5fe8eb7161c', '0x2156d3f282ee0bb63059e8f3464d994e7c4979a9',
  '0x22a591793a9dd506bb3009522dec919120dc3087', '0x26533b903d88221c2eb00182402cf5233dfea371',
  '0x2c186b7ed8efe8cdbe252c98b768a9155df4654f', '0x30c83dd5a31fef1bc6e6cb4eb7cc5aa6a37dfff1',
  '0x3d100406e929bf5bcea8bdb0813e09001640f37c', '0x3d97a5e6b4c5a6dd1eae15d34c26e18efb086408',
  '0x3eec6ac8675ab1b4768f6032f0598e36ac64f415', '0x445ad6f8549c3de03e18bba70aa5bb7670fcf90e',
  '0x47eb6318902311070024dbcec859deb494ffb6c2', '0x54334c1e4e8899faf49255da40e432f6151924d5',
  '0x5c97b58d345036c861e788b9e970df7594aae551', '0x5ff1821d04aed1b2509af88edbc0c726d6c9319e',
  '0x6bdd40c8e96a0c16111daf97ab1fa37fe84583c4', '0x740449c03b079a3033475d86308db9c3db4abb39',
  '0x8174e96f7f7e14b252f20de1e5f932cb5a1a911c', '0x8595898f0d2501fa321f92d2325ad4c798f209fd',
  '0x8dabe02ecf2518091b1d6072759500e7206a5d67', '0x8e6dafcace886235e2c5e93d72d85230b449926d',
  '0xa4e524391a878346a168aabfa984b9b8f94a3db4', '0xa699fd71a98ecbf81fe2252bd9868417d5600a14',
  '0xa6bc0d8281820d44556b7ef63d5f6102b166b201', '0xb05241ea50e9f5f240168cebf7ec7cfc57afa003',
  '0xb0ee8c61c78aa9b7ed138bcc6bce7abec8470038', '0xb5bd20248cfe9480487cc0de0d72d0e19ee0acb6',
  '0xb7175d9a884f90de500212ff70859d8ce49956dd', '0xbc201f2153078c6f59e9b2f0b85711669949e5b8',
  '0xc34d75b2e593f3c1c65be9265ff0289f9351ba4c', '0xc63e67cbd56c3e825f0d6ae64a10a8e4345faa90',
  '0xcbaf0360d7ba83cac29a8926ca01e6a10c5d6da8', '0xdcce3308017d675781d15520809e9e87d6b2cdc4',
  '0xdd26a135412b8b4253f5a2bf216ff65c0bbdbf32', '0xe7dfa1e4e601f8f2cb942d910e01f5b040280a16',
  '0xf0af08d7bc6e4ae42b84771ae3f9da7d8e58b083', '0xf0c38ae1fcd1d8bd72579187a070b703582acfd7',
  '0xf5cae5c0e3a08645b656c68225512d5a7e23f114',
].map((addr) => getAddress(addr));

const babylonRoutes: ClaimRoute[] = BABYLON_GARDEN_ADDRESSES.map((addr) => {
  const protocolId = `babylon-garden-${addr.toLowerCase()}`;
  return {
    protocolId,
    name: `Garden ${addr.slice(0, 10)}...`,
    inputDecimals: 18,
    inputSymbol: "GARDEN",
    outputSymbol: "Various",
    outputDecimals: 18,
    mode: "claimer" as const,
    ...erc20Check(addr),
    buildTxs: (balance: bigint, user: Address, referrer?: Address) => [
      routerApproveTx(addr, balance),
      routerClaimTx(
        PLUGINS.babylon, user, referrer ?? ZERO_ADDRESS,
        encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [addr, balance]),
        "Withdraw from Garden",
      ),
    ],
  };
});

// ─── ENS Deeds ─────────────────────────────────────────────────

export function buildEnsDeedsTxs(deeds: EnsDeed[]): ClaimTx[] {
  return deeds
    .filter((d): d is EnsDeed & { hash: string } => d.hash !== null)
    .map((d) => ({
      to: ENS_REGISTRAR,
      data: encodeFunctionData({ abi: RELEASE_DEED_ABI, functionName: "releaseDeed", args: [d.hash as `0x${string}`] }),
      value: 0n,
      label: `Release ${d.balance_eth.toFixed(4)} ETH`,
      confirmedLabel: "Released!",
    }));
}

// ─── All routes ────────────────────────────────────────────────

const allRoutes: ClaimRoute[] = [
  saiRoute, csaiRoute, ethfinexRoute,
  etherdeltaEthRoute, etherdeltaBnbRoute,
  kintoRoute, rariRoute,
  ...aaveV1Routes,
  ...babylonRoutes,
];

/** Map from protocolId → ClaimRoute */
export const claimRoutes: Record<string, ClaimRoute> = Object.fromEntries(
  allRoutes.map((r) => [r.protocolId, r]),
);
