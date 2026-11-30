import { prisma } from "./prisma";
import type { Stats } from "./flags.mjs";

export async function flagStats(): Promise<Stats> {
  const rows = await prisma.$queryRaw<{ flag: string; total: number; correct: number; recent: boolean[] }[]>`
    SELECT "flag", count(*)::int AS "total", (count(*) FILTER (WHERE "correct"))::int AS "correct",
           (array_agg("correct" ORDER BY "answeredAt" DESC, "id"))[1:3] AS "recent"
    FROM "FlagAttempt" GROUP BY "flag"`;
  return Object.fromEntries(rows.map(({ flag, ...s }) => [flag, s]));
}
