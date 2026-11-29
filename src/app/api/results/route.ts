import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { gameById } from "@/lib/games";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const hash = (s: string) => createHash("sha256").update(s).digest();

function authorized(req: Request) {
  const key = process.env.INGEST_KEY;
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  return !!key && timingSafeEqual(hash(given), hash(key));
}

type In = { game: string; puzzleDate: string; score: number; maxScore: number | null; won: boolean | null; summary: string; raw: object; playedAt: string | null };

function valid(r: unknown): r is In {
  const x = r as In;
  return !!x && typeof x === "object"
    && gameById.has(x.game)
    && typeof x.puzzleDate === "string" && DATE.test(x.puzzleDate)
    && Number.isInteger(x.score) && x.score >= 0 && x.score < 1e6
    && (x.maxScore === null || (Number.isInteger(x.maxScore) && x.maxScore < 1e6))
    && (x.won === null || typeof x.won === "boolean")
    && typeof x.summary === "string" && x.summary.length <= 120
    && !!x.raw && typeof x.raw === "object" && JSON.stringify(x.raw).length < 50_000
    && (x.playedAt === null || (typeof x.playedAt === "string" && !isNaN(Date.parse(x.playedAt))));
}

// Lets the setup page check a key without writing anything.
export async function GET(req: Request) {
  return NextResponse.json({ ok: authorized(req) }, { status: authorized(req) ? 200 : 401 });
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "wrong key" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const list: unknown = body?.results;
  if (!Array.isArray(list) || list.length > 50 || !list.every(valid))
    return NextResponse.json({ error: "bad results" }, { status: 400 });
  const device = typeof body.device === "string" ? body.device.slice(0, 40) || null : null;

  // First result counts. The only overwrite is a provably earlier play arriving late.
  const saved = await prisma.$transaction(list.map((r: In) => prisma.$executeRaw`
    INSERT INTO "Result" ("game","puzzleDate","score","maxScore","won","summary","raw","device","playedAt")
    VALUES (${r.game}, ${r.puzzleDate}, ${r.score}, ${r.maxScore}, ${r.won}, ${r.summary},
            ${JSON.stringify(r.raw)}::jsonb, ${device}, ${r.playedAt ? new Date(r.playedAt) : null})
    ON CONFLICT ("game","puzzleDate") DO UPDATE SET
      "score" = EXCLUDED."score", "maxScore" = EXCLUDED."maxScore", "won" = EXCLUDED."won",
      "summary" = EXCLUDED."summary", "raw" = EXCLUDED."raw", "device" = EXCLUDED."device", "playedAt" = EXCLUDED."playedAt"
    WHERE EXCLUDED."playedAt" < "Result"."playedAt"` as Prisma.PrismaPromise<number>));
  return NextResponse.json({ ok: true, saved: saved.reduce((a, b) => a + b, 0) });
}
