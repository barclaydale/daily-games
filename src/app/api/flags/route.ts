import { NextResponse } from "next/server";
import { cookieOk } from "@/lib/auth";
import { flagByCode } from "@/lib/flags.mjs";
import { prisma } from "@/lib/prisma";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
type In = { id: string; flag: string; correct: boolean; mode: string; hints: number; answer: string | null; at: number };

function valid(r: unknown): r is In {
  const x = r as In;
  return !!x && typeof x === "object"
    && typeof x.id === "string" && UUID.test(x.id)
    && flagByCode.has(x.flag)
    && typeof x.correct === "boolean"
    && (x.mode === "choice" || x.mode === "type")
    && Number.isInteger(x.hints) && x.hints >= 0 && x.hints < 60
    && (x.answer === null || (typeof x.answer === "string" && x.answer.length <= 60))
    && Number.isFinite(x.at) && x.at > 1.7e12;
}

export async function POST(req: Request) {
  if (!(await cookieOk())) return NextResponse.json({ error: "not connected" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const list: unknown = body?.attempts;
  if (!Array.isArray(list) || list.length > 100 || !list.every(valid))
    return NextResponse.json({ error: "bad attempts" }, { status: 400 });
  await prisma.flagAttempt.createMany({
    skipDuplicates: true,
    data: list.map(({ id, flag, correct, mode, hints, answer, at }: In) => ({ id, flag, correct, mode, hints, answer, answeredAt: new Date(Math.min(at, Date.now())) })),
  });
  return NextResponse.json({ ok: true });
}
