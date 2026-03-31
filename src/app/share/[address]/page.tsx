import type { Metadata } from "next";
import Link from "next/link";

interface Props {
  params: Promise<{ address: string }>;
  searchParams: Promise<{ amount?: string; asset?: string; protocol?: string }>;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { address } = await params;
  const sp = await searchParams;
  const amount = sp?.amount ?? "?";
  const asset = sp?.asset ?? "ETH";
  const protocol = sp?.protocol ?? "DeFi";

  const shortAddr = `${address.slice(0, 6)}...${address.slice(-4)}`;
  const title = `${shortAddr} recovered ${amount} ${asset} from ${protocol}`;
  const description = `Check if you also have unclaimed funds from abandoned DeFi protocols at unclaimed.finance`;
  const ogUrl = `https://unclaimed.finance`;
  const imageUrl = `https://unclaimed.finance/api/og?address=${encodeURIComponent(address)}&amount=${encodeURIComponent(amount)}&asset=${encodeURIComponent(asset)}&protocol=${encodeURIComponent(protocol)}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: ogUrl,
      siteName: "Unclaimed Finance",
      type: "website",
      images: [{ url: imageUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function SharePage({ params, searchParams }: Props) {
  const { address } = await params;
  const sp = await searchParams;
  const amount = sp?.amount ?? "?";
  const asset = sp?.asset ?? "ETH";
  const protocol = sp?.protocol ?? "DeFi";

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      {/* Header */}
      <div className="mb-8">
        <span className="text-2xl font-bold">
          <span className="mr-1.5">🔓</span>
          <span className="text-uf-primary">Unclaimed</span>{" "}
          <span className="text-uf-text">Finance</span>
        </span>
      </div>

      {/* Card */}
      <div className="w-full max-w-md rounded-2xl border border-uf-border bg-uf-surface p-8">
        <div className="text-5xl mb-4">🎉</div>
        <p className="text-uf-muted text-sm mb-2">This address recovered</p>
        <div className="text-4xl font-bold text-uf-success my-3 leading-none">
          {amount} <span className="text-2xl">{asset}</span>
        </div>
        <p className="text-uf-muted text-sm mb-2">from {protocol}</p>
        <p className="text-xs text-uf-muted/60 font-mono mb-8">{address}</p>

        <Link
          href="/"
          className="flex items-center justify-center w-full rounded-xl bg-uf-primary px-4 py-3 text-sm font-semibold text-white hover:brightness-110 transition-all"
        >
          Check your own address →
        </Link>
      </div>
    </div>
  );
}
