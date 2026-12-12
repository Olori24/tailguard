import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { rankCoins, diffSnapshots, proposeAction, decideProposal, isSolanaAddress } from "./engine.mjs";
import { fetchCoinGeckoMarkets, checkSolanaMint } from "./clients.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let snapshotState = {};
const proposals = new Map();
const auditLog = [];

function send(res, status, body, type = "application/json") {
  res.writeHead(status, { "content-type": type });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
}

export function createApp({ fetchMarkets = () => fetchCoinGeckoMarkets({ apiKey: process.env.COINGECKO_API_KEY }) } = {}) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname === "/api/health") return send(res, 200, { ok: true, service: "tailguard", mode: process.env.COINGECKO_API_KEY ? "live-coingecko" : "demo-fixture", synthetic: !process.env.COINGECKO_API_KEY });
      if (url.pathname === "/api/scan") {
        const { mode, notice, coins } = await fetchMarkets();
        const ranked = rankCoins(coins);
        const { alerts, state } = diffSnapshots(snapshotState, ranked);
        snapshotState = state;
        auditLog.push({ at: new Date().toISOString(), event: "scan", mode, count: ranked.length, alerts: alerts.length });
        return send(res, 200, {
          mode, notice: notice ?? null, synthetic: mode === "demo-fixture",
          attribution: "Market data by CoinGecko",
          disclaimer: "Risk screening only. Not financial advice. TailGuard never trades; every action needs human approval.",
          alerts, coins: ranked,
        });
      }
      if (url.pathname === "/api/propose" && req.method === "POST") {
        const body = JSON.parse(await readBody(req) || "{}");
        const { coins } = await fetchMarkets();
        const coin = rankCoins(coins).find((c) => c.id === body.coinId);
        if (!coin) return send(res, 404, { error: "coin not in current scan" });
        const proposal = proposeAction(coin, body.action || "add-to-watchlist");
        proposals.set(proposal.id, proposal);
        auditLog.push({ at: new Date().toISOString(), event: "proposal-created", id: proposal.id });
        return send(res, 201, proposal);
      }
      if (url.pathname === "/api/decide" && req.method === "POST") {
        const body = JSON.parse(await readBody(req) || "{}");
        const proposal = proposals.get(body.id);
        if (!proposal) return send(res, 404, { error: "proposal not found" });
        const decided = decideProposal(proposal, body.decision, body.decidedBy);
        proposals.set(decided.id, decided);
        auditLog.push({ at: new Date().toISOString(), event: "proposal-decided", id: decided.id, decision: decided.status });
        return send(res, 200, decided);
      }
      if (url.pathname === "/api/mint") {
        const mint = url.searchParams.get("address") || "";
        if (!isSolanaAddress(mint)) return send(res, 400, { error: "invalid Solana address" });
        return send(res, 200, await checkSolanaMint(mint));
      }
      if (url.pathname === "/api/audit") return send(res, 200, { auditLog });
      if (url.pathname === "/" || url.pathname === "/index.html") {
        return send(res, 200, await readFile(join(root, "public", "index.html"), "utf8"), "text/html; charset=utf-8");
      }
      return send(res, 404, { error: "not found" });
    } catch (err) {
      return send(res, 500, { error: String(err.message || err) });
    }
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 100_000) reject(new Error("body too large")); });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 4173);
  createApp().listen(port, () => console.log(`TailGuard on http://localhost:${port} (${process.env.COINGECKO_API_KEY ? "live CoinGecko" : "demo fixture — set COINGECKO_API_KEY for live data"})`));
}
