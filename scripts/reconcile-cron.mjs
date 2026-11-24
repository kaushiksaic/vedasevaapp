#!/usr/bin/env node
/*
 * Calls the payment reconciliation endpoint, which asks Razorpay for the real state of
 * pending donations (closed browser tabs, missed callbacks, missed webhooks) and updates them.
 *
 * Run once (for crontab / Windows Task Scheduler):
 *   node scripts/reconcile-cron.mjs
 * Run forever, every N minutes (for pm2 / a service):
 *   node scripts/reconcile-cron.mjs --every 5
 *
 * Reads SITE_URL (or NEXT_PUBLIC_SITE_URL) and CRON_SECRET from the environment or from .env.local / .env.
 */
import fs from "node:fs";
import path from "node:path";

for (const file of [".env.local", ".env"]) {
  const p = path.resolve(process.cwd(), file);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const base = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const secret = process.env.CRON_SECRET;
if (!secret) {
  console.error("CRON_SECRET is not set");
  process.exit(1);
}

async function runOnce() {
  const started = new Date().toISOString();
  try {
    const res = await fetch(`${base}/api/cron/reconcile`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(120_000),
    });
    const body = await res.text();
    console.log(`[${started}] ${res.status} ${body}`);
    return res.ok;
  } catch (e) {
    console.error(`[${started}] reconcile failed:`, e.message || e);
    return false;
  }
}

const i = process.argv.indexOf("--every");
const minutes = i > -1 ? Number(process.argv[i + 1]) : 0;

if (minutes > 0) {
  console.log(`Reconciling payments every ${minutes} minute(s) against ${base}`);
  await runOnce();
  setInterval(runOnce, minutes * 60_000);
} else {
  process.exit((await runOnce()) ? 0 : 1);
}
