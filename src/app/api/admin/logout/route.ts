import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, deleteSession } from "@/lib/auth";
import { sameOrigin } from "@/lib/http";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403 });
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);
  const res = NextResponse.redirect(`${SITE.url}/admin/login`, 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
