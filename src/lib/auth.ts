import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "./db";

export const SESSION_COOKIE = "vst_admin";
export const OTP_TTL_SECONDS = 5 * 60;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export function sessionTtlSeconds(remember: boolean) {
  return remember ? 7 * 24 * 3600 : 12 * 3600;
}

/* ---------- passwords: scrypt$N$r$p$salt$hash (base64) ---------- */
export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string) {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, N, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, "base64");
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return crypto.timingSafeEqual(actual, expected);
}

const DUMMY_HASH = hashPassword(crypto.randomBytes(12).toString("hex"));
export function burnPasswordCheck(password: string) {
  verifyPassword(password, DUMMY_HASH);
}

/* ---------- TOTP (RFC 6238, SHA-1, 6 digits, 30s) ---------- */
function base32Decode(input: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    value = (value << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function hotp(key: Buffer, counter: number) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", key).update(buf).digest();
  const o = h[h.length - 1] & 0xf;
  const code = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(code % 1_000_000).padStart(6, "0");
}

export function verifyTotp(secret: string, code: string) {
  if (!/^\d{6}$/.test(code)) return false;
  const key = base32Decode(secret);
  const step = Math.floor(Date.now() / 30_000);
  for (const drift of [-1, 0, 1]) {
    const expected = hotp(key, step + drift);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return true;
  }
  return false;
}

/* ---------- sessions ---------- */
function tokenHash(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  adminId: string,
  stage: "otp_pending" | "active",
  ttlSeconds: number,
  meta: { ip: string | null; userAgent: string | null },
) {
  const token = crypto.randomBytes(32).toString("base64url");
  await query(
    `INSERT INTO admin_sessions (token_hash, admin_id, stage, expires_at, ip, user_agent)
     VALUES ($1, $2, $3, now() + make_interval(secs => $4), $5, $6)`,
    [tokenHash(token), adminId, stage, ttlSeconds, meta.ip, meta.userAgent?.slice(0, 300) ?? null],
  );
  return token;
}

export async function deleteSession(token: string) {
  await query(`DELETE FROM admin_sessions WHERE token_hash = $1`, [tokenHash(token)]);
}

export type AdminSession = {
  admin_id: string;
  stage: "otp_pending" | "active";
  username: string;
  display_name: string;
  totp_secret: string | null;
};

export async function readSession(token: string | undefined) {
  if (!token) return null;
  const r = await query<AdminSession>(
    `SELECT s.admin_id, s.stage, u.username, u.display_name, u.totp_secret
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.admin_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND u.is_active`,
    [tokenHash(token)],
  );
  return r.rows[0] ?? null;
}

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function getAdmin() {
  const jar = await cookies();
  const s = await readSession(jar.get(SESSION_COOKIE)?.value);
  return s && s.stage === "active" ? s : null;
}

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
