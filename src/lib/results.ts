import { prisma } from "./prisma";
import type { Row } from "./games";

export const listResults = (since?: string): Promise<Row[]> =>
  prisma.result.findMany({
    where: since ? { puzzleDate: { gte: since } } : undefined,
    orderBy: [{ puzzleDate: "desc" }, { id: "asc" }],
    select: { id: true, game: true, puzzleDate: true, score: true, maxScore: true, won: true, summary: true, percentile: true, device: true },
  });
