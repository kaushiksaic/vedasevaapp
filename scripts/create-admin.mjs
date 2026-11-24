#!/usr/bin/env node
/*
 * Prints an INSERT statement for a new admin user, to paste into pgAdmin.
 *
 *   npm run create-admin -- --username trustadmin --name "Trust admin" [--email info@vedamata.in] [--totp]
 *
 * You are prompted for the password (it is not echoed). With --totp, a secret for an
 * authenticator app (Google Authenticator, Microsoft Authenticator, Authy…) is generated
 * and the login asks for a 6-digit code after the password.
 */
import crypto from "node:crypto";
import readline from "node:readline";

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i > -1 ? args[i + 1] : undefined;
};

const username = (arg("username") || "").trim().toLowerCase();
const displayName = (arg("name") || username).trim();
const email = (arg("email") || "").trim().toLowerCase() || null;
const withTotp = args.includes("--totp");

if (!username) {
  console.error('Usage: npm run create-admin -- --username <username> --name "<display name>" [--email <email>] [--totp]');
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString("base64")}$${hash.toString("base64")}`;
}

function base32(buf) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += alphabet[(value << (5 - bits)) & 31];
  return out;
}

const sql = (v) => (v == null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);

const password = await askHidden("Password (min 10 characters): ");
if (password.length < 10) {
  console.error("Password must be at least 10 characters.");
  process.exit(1);
}
const confirm = await askHidden("Repeat password: ");
if (password !== confirm) {
  console.error("Passwords do not match.");
  process.exit(1);
}

const totpSecret = withTotp ? base32(crypto.randomBytes(20)) : null;

console.log("\n-- Run this in pgAdmin:\n");
console.log(
  `INSERT INTO admin_users (username, email, display_name, password_hash, totp_secret)\nVALUES (${sql(username)}, ${sql(email)}, ${sql(displayName)}, ${sql(hashPassword(password))}, ${sql(totpSecret)});\n`,
);

if (totpSecret) {
  const label = encodeURIComponent(`Vedamata Seva Trust:${username}`);
  console.log("-- Add this account to your authenticator app:");
  console.log(`--   Secret key: ${totpSecret}`);
  console.log(`--   or open/scan: otpauth://totp/${label}?secret=${totpSecret}&issuer=${encodeURIComponent("Vedamata Seva Trust")}`);
}
