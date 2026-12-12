# TailGuard

**An AI agent that watches long-tail Solana tokens — and asks a human before it acts.**

Built for the Superteam × CoinGecko **Long Tail** hackathon, AI Agents track
(submissions close 15 December 2026, 23:59 UTC). Built during the hackathon
window (from 12 December 2026); no prior project was reused.

## The problem
Long-tail Solana tokens are where retail users get hurt: thin volume, vertical
pumps, weekly collapses and no plain-language explanation. Most "AI trading
agents" make this worse by acting autonomously. TailGuard does the opposite:
it monitors, explains risk, and **proposes** — a named human approves or
rejects. It contains no trading, signing or transfer code path at all.

## What it does
1. **Scan** — pulls Solana-ecosystem market data from the CoinGecko API
   (market cap, 24h volume, 24h/7d change, ATH distance).
2. **Score** — a transparent rules engine (0–100) flags thin volume,
   churn spikes, extreme moves, weekly collapses and missing data, with a
   plain-language reason for every point gained or lost.
3. **Monitor** — snapshot diffing alerts only on material score/verdict
   changes, with a 1-hour per-token cooldown against alert spam.
4. **Verify onchain** — read-only Solana JSON-RPC `getTokenSupply` checks a
   mint exists; optional Phantom wallet connect is read-only (public key).
5. **Propose, never execute** — the agent creates approval packets
   (watchlist / deeper research / dismiss). Trading actions are refused in
   code. Every scan, proposal and decision lands in an audit log.

## How CoinGecko API is used
`GET /coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&price_change_percentage=24h,7d`
with the key sent as `x-cg-demo-api-key` from the `COINGECKO_API_KEY`
environment variable. The key is never committed, logged or returned by the
API. Market data is attributed in the UI and API responses ("Market data by
CoinGecko").

## How Solana is used
- Tokens are drawn from CoinGecko's Solana-ecosystem category.
- Mint addresses are validated (base58) and verified read-only against
  Solana mainnet JSON-RPC (`getTokenSupply`).
- Optional Phantom wallet connection (read-only public key) in the UI.
- No transaction is ever constructed or signed — by design.

## Run it
```bash
npm test    # 11 tests, no network, no dependencies
npm start   # http://localhost:4173 — demo-fixture mode without a key
```
Live mode (required for the judged demo):
```bash
export COINGECKO_API_KEY="your-key-here"   # never commit this
npm start   # banner switches to LIVE; /api/health reports live-coingecko
```
Without a key the app runs in **demo-fixture mode**: 8 synthetic coins, a
prominent `SYNTHETIC DEMO DATA` banner in the UI, and
`"mode":"demo-fixture","synthetic":true` plus a notice in every API response.
Fixture coins are illustrative only — not real tokens, prices or results.
The same code path serves live CoinGecko data the moment a key is set; no
code change is needed. Zero npm dependencies; Node ≥ 20.

## Demo flow (works in both modes)
1. Run scan → ranked tokens, verdict badges, score meters, plain reasons.
2. Propose watchlist / deeper research → `awaiting-human-approval`.
3. Approve or reject as the named human → recorded, `executed:false` always.
4. Verify a Solana mint read-only (`getTokenSupply`) and show the audit log.
5. Try a trading action via the API → refused in code.

## API
- `GET /api/health` · `GET /api/scan` · `GET /api/mint?address=…`
- `POST /api/propose {coinId, action}` · `POST /api/decide {id, decision, decidedBy}`
- `GET /api/audit`

## Architecture
`src/engine.mjs` pure scoring/alerts/approval gate · `src/clients.mjs`
CoinGecko + Solana RPC clients (key from env only) · `src/server.mjs`
zero-dependency HTTP API · `public/index.html` dashboard ·
`test/engine.test.mjs` node:test suite.

## Honesty notes
Risk screening only — not financial advice, no return promises, no fabricated
results. AI-assisted development is disclosed in the submission. MIT licence.
