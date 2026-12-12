import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreCoin, normaliseCoin, rankCoins, diffSnapshots, proposeAction, decideProposal, isSolanaAddress } from "../src/engine.mjs";
import { fetchCoinGeckoMarkets, checkSolanaMint, DEMO_FIXTURE } from "../src/clients.mjs";

const healthy = { id: "a", symbol: "a", name: "A", current_price: 1, market_cap: 3_000_000, total_volume: 450_000, price_change_percentage_24h: 6, price_change_percentage_7d_in_currency: 15, ath_change_percentage: -30, platforms: { solana: "11111111111111111111111111111111" } };
const rug = { id: "b", symbol: "b", name: "B", current_price: 0.001, market_cap: 90_000, total_volume: 300, price_change_percentage_24h: 90, price_change_percentage_7d_in_currency: -70, ath_change_percentage: -98 };

test("healthy long-tail coin scores watch, thin collapsing coin scores avoid", () => {
  assert.equal(scoreCoin(normaliseCoin(healthy)).verdict, "watch");
  const bad = scoreCoin(normaliseCoin(rug));
  assert.equal(bad.verdict, "avoid");
  assert.ok(bad.flags.includes("thin-volume"));
  assert.ok(bad.flags.includes("extreme-24h-move"));
});

test("missing market cap is avoid, never silently scored", () => {
  const c = scoreCoin(normaliseCoin({ id: "x", symbol: "x" }));
  assert.equal(c.verdict, "avoid");
  assert.ok(c.flags.includes("missing-market-cap"));
});

test("ranking is by score descending and fixture ranks steady first", () => {
  const ranked = rankCoins(DEMO_FIXTURE);
  assert.ok(ranked[0].score >= ranked.at(-1).score);
  assert.equal(ranked.at(-1).verdict, "avoid");
});

test("alerts fire on score shift but respect cooldown", () => {
  const prev = { a: { score: 80, verdict: "watch", lastAlertAt: 0 } };
  const next = [{ id: "a", symbol: "A", score: 50, verdict: "caution" }];
  const first = diffSnapshots(prev, next, { now: 10_000_000 });
  assert.equal(first.alerts.length, 1);
  const second = diffSnapshots(first.state, [{ id: "a", symbol: "A", score: 20, verdict: "avoid" }], { now: 10_100_000 });
  assert.equal(second.alerts.length, 0, "cooldown suppresses repeat alerts");
});

test("agent can only propose; trading actions are refused", () => {
  const coin = scoreCoin(normaliseCoin(healthy));
  const p = proposeAction(coin, "add-to-watchlist");
  assert.equal(p.status, "awaiting-human-approval");
  assert.equal(p.executed, false);
  assert.throws(() => proposeAction(coin, "buy"), /never trades/);
  assert.throws(() => proposeAction(coin, "swap"), /never trades/);
});

test("approval records a named human and still executes nothing", () => {
  const p = proposeAction(scoreCoin(normaliseCoin(healthy)));
  assert.throws(() => decideProposal(p, "approved", ""), /named human/);
  const d = decideProposal(p, "approved", "Bolaji Akande");
  assert.equal(d.status, "approved");
  assert.equal(d.executed, false);
});

test("solana address validation", () => {
  assert.equal(isSolanaAddress("11111111111111111111111111111111"), true);
  assert.equal(isSolanaAddress("not an address!"), false);
  assert.equal(isSolanaAddress(""), false);
});

test("without a key, client is explicitly demo-fixture mode", async () => {
  const r = await fetchCoinGeckoMarkets({});
  assert.equal(r.mode, "demo-fixture");
});

test("with a key, client calls CoinGecko and never returns the key", async () => {
  let seenHeaders;
  const fetchImpl = async (url, opts) => {
    seenHeaders = opts.headers;
    assert.match(url, /category=solana-ecosystem/);
    return { ok: true, json: async () => [healthy] };
  };
  const r = await fetchCoinGeckoMarkets({ apiKey: "test-key-not-real", fetchImpl });
  assert.equal(r.mode, "live-coingecko");
  assert.equal(seenHeaders["x-cg-demo-api-key"], "test-key-not-real");
  assert.ok(!JSON.stringify(r).includes("test-key-not-real"));
});

test("solana mint check is read-only getTokenSupply", async () => {
  let method;
  const fetchImpl = async (url, opts) => {
    method = JSON.parse(opts.body).method;
    return { ok: true, json: async () => ({ result: { value: { uiAmountString: "1000", decimals: 6 } } }) };
  };
  const r = await checkSolanaMint("11111111111111111111111111111111", { fetchImpl });
  assert.equal(method, "getTokenSupply");
  assert.equal(r.exists, true);
});

test("demo fixture is synthetic, labelled and covers verdict range", async () => {
  const { fetchCoinGeckoMarkets, DEMO_NOTICE } = await import("../src/clients.mjs");
  const r = await fetchCoinGeckoMarkets({});
  assert.equal(r.mode, "demo-fixture");
  assert.match(r.notice, /SYNTHETIC DEMO DATA/);
  assert.match(DEMO_NOTICE, /not real tokens/);
  assert.ok(r.coins.length >= 8);
  assert.ok(r.coins.every((c) => /fixture/i.test(c.name)));
  const verdicts = new Set(rankCoins(r.coins).map((c) => c.verdict));
  assert.ok(verdicts.has("watch") && verdicts.has("avoid"));
});
