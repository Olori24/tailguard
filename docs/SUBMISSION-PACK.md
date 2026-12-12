# Long Tail submission pack — TailGuard (AI Agents track)

Deadline: **15 Dec 2026, 23:59 UTC** (16 Dec, 00:59 WAT). Results 22 Dec.
Prizes (cash): 1st $3,000 USDC · 2nd $2,000 · 3rd $1,250 (4th/5th: API plan only, no cash).
Listing: https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/

## ⚠ Bolaji-only actions (status 12 Dec)
CoinGecko Analyst claim is BLOCKED pending Bolaji's Superteam Earn profile URL
(Superteam security check blocked account creation in agent browsers). Do not
create accounts in another name/country. Nigeria = country of residence.

## ⚠ TODAY (12 Dec) — Bolaji-only, before 23:59 UTC / 00:59 WAT
1. Claim the free CoinGecko Analyst access on the listing's access form
   (form closes 12 Dec 23:59 UTC; key emailed, free to 31 Dec). Without it
   the demo cannot run on live data and fixture mode will not win.
2. Create/confirm Superteam Earn account in your own name + Solana wallet
   for USDC payout if you win. Never share seed phrase or bank details in chat.

## Paste-ready fields
- **Project name:** TailGuard
- **One-line pitch:** An AI agent that monitors long-tail Solana tokens with
  CoinGecko data, explains liquidity/volatility risk in plain language, and
  proposes actions a human must approve — it never trades.
- **How CoinGecko API is used:** Solana-ecosystem markets endpoint (market
  cap, volume, 24h/7d change, ATH distance) drives a transparent 0–100 risk
  score, snapshot-diff alerts with cooldown, and plain-language flags.
  Data attributed in UI/API. Key via env var only, never committed.
- **How Solana is used:** Solana-ecosystem token universe; mint validation +
  read-only mainnet `getTokenSupply` verification; optional read-only Phantom
  connect. No signing/trading code exists — human approval gate by design.
- **AI disclosure:** Built with AI coding assistance (Fikayo/Muse) under
  Bolaji Akande's direction; all claims verified against running tests.
  Demo data is live CoinGecko data, not fabricated.

## 3-minute demo script
0:00 Problem: long-tail tokens, thin volume, autonomous agents making it worse.
0:30 Live scan (live mode badge visible) — ranked tokens, verdicts, reasons.
1:15 Open a flagged token: thin-volume + extreme-move flags explained.
1:45 Propose watchlist → "awaiting-human-approval", show trading action refused.
2:15 Mint check on Solana RPC + audit log.
2:40 Close: monitor + explain + human decides. Proof, not promises.

## Remaining checklist (Bolaji approves each)
- [ ] Claim CoinGecko Analyst key TODAY; test `COINGECKO_API_KEY=… npm start` live
- [x] Repo published publicly on GitHub (MIT) — no `.env`/key committed (see README)
- [ ] Record ≤3-min demo video (YouTube/Loom/X, link-viewable) using script above
- [ ] Submit on Superteam Earn before 15 Dec 23:59 UTC: live/demo link, public repo,
      video, README (done), X handle
- [ ] Optional build-in-public post tagging @coingecko_api and @superteam
- [ ] If won: claim USDC to own wallet via Superteam Earn only; convert to naira yourself


## Exact Superteam submission steps (Bolaji, ~10 min once unblocked)
1. On your own device, sign up / log in at superteam.fun/earn with your own
   name, country of residence = Nigeria. Complete profile; copy profile URL.
2. Send Fikayo the profile URL only (never password, seed phrase or bank details).
3. Claim CoinGecko Analyst access via the listing form before 12 Dec 23:59 UTC
   if still open; key arrives by email. Keep the key private — set it only as
   the `COINGECKO_API_KEY` environment variable locally, never in chat/GitHub.
4. Verify live mode: `COINGECKO_API_KEY=... npm start`, open localhost:4173,
   confirm green LIVE banner and `/api/health` = live-coingecko.
5. Record ≤3-min demo (script above; fallback script below if no key yet).
6. Open https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/
   → Submit → paste fields from this pack + public repo URL + demo video link
   + X handle. Screenshot the confirmation.
7. Submit well before 15 Dec 2026 23:59 UTC (16 Dec 00:59 WAT). If won, claim
   USDC only inside Superteam Earn to your own Solana wallet.

## Fallback demo if CoinGecko key has not arrived
Record in demo-fixture mode and say on camera: "This is clearly labelled
synthetic demo data — 8 fixture coins, not real tokens or prices. The identical
code path switches to live CoinGecko Solana-ecosystem data when the Analyst key
is set; here is the endpoint, header and env-var wiring in the code."
Show: synthetic banner → scan/verdicts/reasons → propose → human approve/reject
(executed:false) → trading action refused → mint check → audit log → tests 11/11.
Never present fixture data as live; judges disqualify fabricated results.
Re-record in live mode before submitting if the key arrives in time.
