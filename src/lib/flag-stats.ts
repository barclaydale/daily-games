import { prisma } from "./prisma";
import type { Stats } from "./flags.mjs";

export async function flagStats(): Promise<Stats> {
  const rows = await prisma.$queryRaw<{ flag: string; total: number; correct: number; hinted: number; recent: boolean[]; recentHints: number[] }[]>`
    SELECT "flag", count(*)::int AS "total", (count(*) FILTER (WHERE "correct"))::int AS "correct",
           (count(*) FILTER (WHERE "correct" AND "hints" > 0))::int AS "hinted",
           (array_agg("correct" ORDER BY "answeredAt" DESC, "id"))[1:3] AS "recent",
           (array_agg("hints" ORDER BY "answeredAt" DESC, "id"))[1:3] AS "recentHints"
    FROM "FlagAttempt" GROUP BY "flag"`;
  return Object.fromEntries(rows.map(({ flag, ...s }) => [flag, s]));
}
