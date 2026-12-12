// TailGuard risk engine. Pure functions, no network, no trading.
// Scores long-tail tokens from CoinGecko market fields. A high score means
// "worth a human look", never "buy". Every action requires human approval.

export function clamp(n, lo = 0, hi = 100) {
  return Math.max(lo, Math.min(hi, n));
}

export function normaliseCoin(raw = {}) {
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
  return {
    id: String(raw.id ?? ""),
    symbol: String(raw.symbol ?? "").toUpperCase(),
    name: String(raw.name ?? raw.id ?? "Unknown"),
    priceUsd: num(raw.current_price ?? raw.priceUsd),
    marketCapUsd: num(raw.market_cap ?? raw.marketCapUsd),
    volume24hUsd: num(raw.total_volume ?? raw.volume24hUsd),
    change24hPct: num(raw.price_change_percentage_24h ?? raw.change24hPct),
    change7dPct: num(raw.price_change_percentage_7d_in_currency ?? raw.change7dPct),
    athChangePct: num(raw.ath_change_percentage ?? raw.athChangePct),
    lastUpdated: raw.last_updated ?? raw.lastUpdated ?? null,
    solanaMint: raw.solanaMint ?? raw.platforms?.solana ?? null,
  };
}

export function scoreCoin(coin) {
  const reasons = [];
  const flags = [];
  let score = 50;

  const mcap = coin.marketCapUsd;
  const vol = coin.volume24hUsd;
  if (mcap == null || mcap <= 0) {
    flags.push("missing-market-cap");
    score -= 20;
    reasons.push("No reliable market cap from CoinGecko — treat as unverified.");
  } else if (mcap < 100_000) {
    flags.push("micro-cap");
    score -= 15;
    reasons.push(`Micro market cap ($${Math.round(mcap).toLocaleString()}) — exit liquidity may vanish.`);
  } else if (mcap < 5_000_000) {
    score += 5;
    reasons.push("Long-tail size: small enough to be overlooked, large enough to measure.");
  } else {
    score += 10;
    reasons.push("Established market cap for a long-tail asset.");
  }

  if (vol == null || mcap == null || mcap <= 0) {
    flags.push("missing-volume");
    score -= 10;
  } else {
    const ratio = vol / mcap;
    if (ratio < 0.01) {
      flags.push("thin-volume");
      score -= 20;
      reasons.push(`24h volume is only ${(ratio * 100).toFixed(2)}% of market cap — thin trading.`);
    } else if (ratio > 1.5) {
      flags.push("churn-spike");
      score -= 10;
      reasons.push("Volume exceeds 1.5x market cap in 24h — possible churn or wash activity.");
    } else if (ratio >= 0.05 && ratio <= 0.6) {
      score += 15;
      reasons.push(`Healthy turnover: volume is ${(ratio * 100).toFixed(1)}% of market cap.`);
    } else {
      score += 5;
      reasons.push(`Turnover ratio ${(ratio * 100).toFixed(1)}% is within a watchable range.`);
    }
  }

  const c24 = coin.change24hPct;
  if (c24 != null) {
    if (Math.abs(c24) > 60) {
      flags.push("extreme-24h-move");
      score -= 20;
      reasons.push(`Extreme 24h move (${c24.toFixed(1)}%) — momentum chasing risk.`);
    } else if (Math.abs(c24) > 25) {
      flags.push("sharp-24h-move");
      score -= 8;
      reasons.push(`Sharp 24h move (${c24.toFixed(1)}%).`);
    } else if (c24 > 2 && c24 <= 25) {
      score += 8;
      reasons.push(`Measured 24h strength (+${c24.toFixed(1)}%), not a vertical spike.`);
    }
  }

  const c7 = coin.change7dPct;
  if (c7 != null && c7 < -50) {
    flags.push("weekly-collapse");
    score -= 15;
    reasons.push(`Down ${Math.abs(c7).toFixed(1)}% in 7 days — falling-knife risk.`);
  } else if (c7 != null && c7 > 0 && c7 <= 80) {
    score += 7;
    reasons.push(`Positive 7-day trend (+${c7.toFixed(1)}%).`);
  }

  if (coin.athChangePct != null && coin.athChangePct < -95) {
    flags.push("far-below-ath");
    score -= 10;
    reasons.push(`Trading ${Math.abs(coin.athChangePct).toFixed(1)}% below all-time high.`);
  }

  if (!coin.solanaMint) {
    flags.push("no-solana-mint");
    reasons.push("No Solana mint address on record — onchain verification unavailable.");
  }

  score = Math.round(clamp(score));
  const verdict = flags.includes("missing-market-cap") || score < 35
    ? "avoid"
    : score < 60
      ? "caution"
      : "watch";
  return { ...coin, score, verdict, flags, reasons };
}

export function rankCoins(rawCoins) {
  return rawCoins.map((c) => scoreCoin(normaliseCoin(c)))
    .sort((a, b) => b.score - a.score);
}

// Snapshot diffing for the monitoring agent: alert only on material change,
// with a cooldown so the same token cannot spam the human.
export function diffSnapshots(prev = {}, next = [], { now = Date.now(), cooldownMs = 3_600_000, scoreDelta = 15 } = {}) {
  const alerts = [];
  const state = { ...prev };
  for (const coin of next) {
    const before = prev[coin.id];
    const lastAlertAt = before?.lastAlertAt ?? 0;
    const cooled = now - lastAlertAt >= cooldownMs;
    if (before && cooled && Math.abs(coin.score - before.score) >= scoreDelta) {
      alerts.push({
        coinId: coin.id, symbol: coin.symbol, type: "score-shift",
        from: before.score, to: coin.score, verdict: coin.verdict,
        message: `${coin.symbol} risk score moved ${before.score} -> ${coin.score} (${coin.verdict}). Human review required; no action taken.`,
      });
      state[coin.id] = { score: coin.score, verdict: coin.verdict, lastAlertAt: now };
    } else if (before && cooled && before.verdict !== coin.verdict) {
      alerts.push({
        coinId: coin.id, symbol: coin.symbol, type: "verdict-change",
        from: before.verdict, to: coin.verdict,
        message: `${coin.symbol} verdict changed ${before.verdict} -> ${coin.verdict}. Human review required; no action taken.`,
      });
      state[coin.id] = { score: coin.score, verdict: coin.verdict, lastAlertAt: now };
    } else {
      state[coin.id] = { score: coin.score, verdict: coin.verdict, lastAlertAt };
    }
  }
  return { alerts, state };
}

// Human-approval gate: the agent can only *propose*. It has no signing,
// swapping or transfer code path at all.
export function proposeAction(coin, action = "add-to-watchlist") {
  const allowed = ["add-to-watchlist", "request-deeper-research", "dismiss"];
  if (!allowed.includes(action)) {
    throw new Error(`Action "${action}" is not permitted. TailGuard never trades, signs or transfers.`);
  }
  return {
    id: `proposal-${coin.id}-${action}`,
    coinId: coin.id, symbol: coin.symbol, action,
    score: coin.score, verdict: coin.verdict, flags: coin.flags,
    status: "awaiting-human-approval",
    requiresHumanApproval: true,
    executed: false,
  };
}

export function decideProposal(proposal, decision, decidedBy) {
  if (!["approved", "rejected"].includes(decision)) throw new Error("decision must be approved or rejected");
  if (!decidedBy) throw new Error("a named human must decide");
  // Even an approved proposal only records intent for a watchlist/research
  // task. There is deliberately no execution step.
  return { ...proposal, status: decision, decidedBy, executed: false };
}

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export function isSolanaAddress(addr) {
  return typeof addr === "string" && BASE58.test(addr);
}
