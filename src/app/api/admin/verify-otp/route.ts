import { NextResponse, type NextRequest } from "next/server";
import {
  LOCK_MINUTES,
  MAX_FAILED_ATTEMPTS,
  SESSION_COOKIE,
  cookieOptions,
  createSession,
  deleteSession,
  readSession,
  sessionTtlSeconds,
  verifyTotp,
} from "@/lib/auth";
import { query } from "@/lib/db";
import { clientIp, rateLimit, sameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  const ip = clientIp(req);
  if (!rateLimit(`otp:${ip}`, 20, 10 * 60_000)) {
    return NextResponse.json({ ok: false, message: "Too many attempts. Please wait and try again." }, { status: 429 });
  }

  const pendingToken = req.cookies.get(SESSION_COOKIE)?.value;
  const session = await readSession(pendingToken);
  if (!pendingToken || !session || session.stage !== "otp_pending" || !session.totp_secret) {
    return NextResponse.json({ ok: false, expired: true, message: "Your sign-in expired. Please start again." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const code = typeof body.code === "string" ? body.code : "";
  const remember = body.remember === true;

  if (!verifyTotp(session.totp_secret, code)) {
    const r = await query<{ locked: boolean }>(
      `UPDATE admin_users
          SET failed_attempts = CASE WHEN failed_attempts + 1 >= $2 THEN 0 ELSE failed_attempts + 1 END,
              locked_until    = CASE WHEN failed_attempts + 1 >= $2 THEN now() + make_interval(mins => $3) ELSE locked_until END
        WHERE id = $1
        RETURNING locked_until > now() AS locked`,
      [session.admin_id, MAX_FAILED_ATTEMPTS, LOCK_MINUTES],
    );
    if (r.rows[0]?.locked) {
      await deleteSession(pendingToken);
      const res = NextResponse.json(
        { ok: false, expired: true, message: "Too many incorrect codes. Please sign in again later." },
        { status: 423 },
      );
      res.cookies.delete(SESSION_COOKIE);
      return res;
    }
    return NextResponse.json({ ok: false, message: "That code was not correct." }, { status: 401 });
  }

  await deleteSession(pendingToken);
  const ttl = sessionTtlSeconds(remember);
  const token = await createSession(session.admin_id, "active", ttl, { ip, userAgent: req.headers.get("user-agent") });
  await query(`UPDATE admin_users SET failed_attempts = 0, last_login_at = now() WHERE id = $1`, [session.admin_id]);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, cookieOptions(ttl));
  return res;
}
