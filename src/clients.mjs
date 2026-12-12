// External clients. Keys come only from environment variables and are never
// logged or returned. Without a CoinGecko key the app runs in clearly
// labelled demo-fixture mode; live mode is required for the real submission
// demo (the hackathon rules disqualify fabricated results).

export const DEMO_FIXTURE = [
  { id: "demo-alpha", symbol: "dalp", name: "Demo Alpha (fixture)", current_price: 0.42, market_cap: 2_400_000, total_volume: 310_000, price_change_percentage_24h: 8.4, price_change_percentage_7d_in_currency: 22.1, ath_change_percentage: -38, platforms: { solana: "11111111111111111111111111111111" } },
  { id: "demo-thin", symbol: "dthin", name: "Demo Thin (fixture)", current_price: 0.003, market_cap: 180_000, total_volume: 900, price_change_percentage_24h: 71.2, price_change_percentage_7d_in_currency: -64.0, ath_change_percentage: -97.5 },
  { id: "demo-steady", symbol: "dsty", name: "Demo Steady (fixture)", current_price: 1.18, market_cap: 14_000_000, total_volume: 1_900_000, price_change_percentage_24h: 3.1, price_change_percentage_7d_in_currency: 9.6, ath_change_percentage: -21 },
  { id: "demo-churn", symbol: "dchn", name: "Demo Churn (fixture)", current_price: 0.08, market_cap: 900_000, total_volume: 2_100_000, price_change_percentage_24h: 34.0, price_change_percentage_7d_in_currency: 55.0, ath_change_percentage: -62 },
  { id: "demo-micro", symbol: "dmic", name: "Demo Micro (fixture)", current_price: 0.001, market_cap: 45_000, total_volume: 600, price_change_percentage_24h: -18.0, price_change_percentage_7d_in_currency: -38.0, ath_change_percentage: -91 },
  { id: "demo-caution", symbol: "dcau", name: "Demo Caution (fixture)", current_price: 0.55, market_cap: 3_800_000, total_volume: 95_000, price_change_percentage_24h: -9.5, price_change_percentage_7d_in_currency: 4.0, ath_change_percentage: -70 },
  { id: "demo-nodata", symbol: "dnod", name: "Demo No-Data (fixture)", current_price: 0.02, market_cap: null, total_volume: null, price_change_percentage_24h: null, price_change_percentage_7d_in_currency: null, ath_change_percentage: null },
  { id: "demo-recovery", symbol: "drec", name: "Demo Recovery (fixture)", current_price: 0.9, market_cap: 6_500_000, total_volume: 720_000, price_change_percentage_24h: 12.0, price_change_percentage_7d_in_currency: 31.0, ath_change_percentage: -48 },
];
export const DEMO_NOTICE = "SYNTHETIC DEMO DATA — illustrative fixtures only, not real tokens, prices or results. Set COINGECKO_API_KEY for live CoinGecko data.";

export async function fetchCoinGeckoMarkets({ apiKey, fetchImpl = fetch, perPage = 50 } = {}) {
  if (!apiKey) return { mode: "demo-fixture", notice: DEMO_NOTICE, coins: DEMO_FIXTURE };
  const base = process.env.COINGECKO_BASE_URL || "https://api.coingecko.com/api/v3";
  const url = `${base}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=${perPage}&page=1&price_change_percentage=24h,7d`;
  const res = await fetchImpl(url, { headers: { "x-cg-demo-api-key": apiKey, accept: "application/json" } });
  if (!res.ok) throw new Error(`CoinGecko request failed: HTTP ${res.status}`);
  const coins = await res.json();
  if (!Array.isArray(coins)) throw new Error("CoinGecko returned an unexpected payload");
  return { mode: "live-coingecko", notice: "Live market data by CoinGecko.", coins };
}

// Read-only Solana check: confirms a mint exists onchain via public JSON-RPC.
// No wallet, no signing, no transaction is ever constructed.
export async function checkSolanaMint(mint, { rpcUrl = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com", fetchImpl = fetch } = {}) {
  const res = await fetchImpl(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTokenSupply", params: [mint] }),
  });
  if (!res.ok) throw new Error(`Solana RPC failed: HTTP ${res.status}`);
  const body = await res.json();
  if (body.error) return { mint, exists: false, error: body.error.message ?? "rpc error" };
  return { mint, exists: true, supply: body.result?.value?.uiAmountString ?? null, decimals: body.result?.value?.decimals ?? null };
}
