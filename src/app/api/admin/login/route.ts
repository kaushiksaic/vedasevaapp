import { NextResponse, type NextRequest } from "next/server";
import {
  LOCK_MINUTES,
  MAX_FAILED_ATTEMPTS,
  OTP_TTL_SECONDS,
  SESSION_COOKIE,
  burnPasswordCheck,
  cookieOptions,
  createSession,
  sessionTtlSeconds,
  verifyPassword,
} from "@/lib/auth";
import { query } from "@/lib/db";
import { clientIp, rateLimit, sameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

const GENERIC = "Those details did not match. Please try again.";

type AdminRow = {
  id: string;
  password_hash: string;
  totp_secret: string | null;
  is_active: boolean;
  locked_minutes: number | null;
};

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  const ip = clientIp(req);
  if (!rateLimit(`login:${ip}`, 20, 10 * 60_000)) {
    return NextResponse.json({ ok: false, message: "Too many attempts. Please wait and try again." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase().slice(0, 160) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  const remember = body.remember === true;
  if (!username || !password) {
    return NextResponse.json({ ok: false, message: "Please enter your username and password." }, { status: 400 });
  }

  const r = await query<AdminRow>(
    `SELECT id, password_hash, totp_secret, is_active,
            CASE WHEN locked_until > now() THEN ceil(extract(epoch FROM locked_until - now()) / 60)::int END AS locked_minutes
       FROM admin_users WHERE username = $1 OR email = $1 LIMIT 1`,
    [username],
  );
  const user = r.rows[0];
  if (!user || !user.is_active) {
    burnPasswordCheck(password);
    return NextResponse.json({ ok: false, message: GENERIC }, { status: 401 });
  }
  if (user.locked_minutes) {
    return NextResponse.json(
      { ok: false, message: `Too many failed attempts. Try again in ${user.locked_minutes} minute(s).` },
      { status: 423 },
    );
  }

  if (!verifyPassword(password, user.password_hash)) {
    await query(
      `UPDATE admin_users
          SET failed_attempts = CASE WHEN failed_attempts + 1 >= $2 THEN 0 ELSE failed_attempts + 1 END,
              locked_until    = CASE WHEN failed_attempts + 1 >= $2 THEN now() + make_interval(mins => $3) ELSE locked_until END
        WHERE id = $1`,
      [user.id, MAX_FAILED_ATTEMPTS, LOCK_MINUTES],
    );
    return NextResponse.json({ ok: false, message: GENERIC }, { status: 401 });
  }

  const meta = { ip, userAgent: req.headers.get("user-agent") };
  const otpRequired = Boolean(user.totp_secret);
  const ttl = otpRequired ? OTP_TTL_SECONDS : sessionTtlSeconds(remember);
  const token = await createSession(user.id, otpRequired ? "otp_pending" : "active", ttl, meta);

  if (otpRequired) {
    await query(`UPDATE admin_users SET failed_attempts = 0 WHERE id = $1`, [user.id]);
  } else {
    await query(`UPDATE admin_users SET failed_attempts = 0, last_login_at = now() WHERE id = $1`, [user.id]);
  }

  const res = NextResponse.json({ ok: true, otpRequired });
  res.cookies.set(SESSION_COOKIE, token, cookieOptions(ttl));
  return res;
}
