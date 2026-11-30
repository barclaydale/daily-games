import { NextResponse } from "next/server";
import { COOKIE, bearerOk, cookieValue } from "@/lib/auth";

// Remembers this browser, so pages on the site can save without the key.
export async function POST(req: Request) {
  if (!bearerOk(req)) return NextResponse.json({ error: "wrong key" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, cookieValue(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 400 * 86400 });
  return res;
}
