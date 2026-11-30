import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "dg-auth";
const hash = (s: string) => createHash("sha256").update(s).digest();

export function keyMatches(given: string) {
  const key = process.env.INGEST_KEY;
  return !!key && timingSafeEqual(hash(given), hash(key));
}

export const bearerOk = (req: Request) => keyMatches(req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");

// The cookie holds a value derived from the key, never the key. Changing the key signs every browser out.
export const cookieValue = () => createHmac("sha256", process.env.INGEST_KEY ?? "").update("daily-games cookie").digest("hex");

export async function cookieOk() {
  const given = (await cookies()).get(COOKIE)?.value;
  return !!process.env.INGEST_KEY && !!given && timingSafeEqual(hash(given), hash(cookieValue()));
}
