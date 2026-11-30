"use client";
import { useState } from "react";
import { GAMES, gameById, type Row } from "@/lib/games";

const longDate = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" });

export default function RecordsList({ rows }: { rows: Row[] }) {
  const [game, setGame] = useState("all");
  const shown = rows.filter((r) => game === "all" || r.game === game);
  const days = [...new Set(shown.map((r) => r.puzzleDate))];
  return (
    <>
      <div className="chips">
        {[{ id: "all", name: "All" }, ...GAMES].map((g) => (
          <button key={g.id} type="button" aria-pressed={game === g.id} onClick={() => setGame(g.id)}>{g.name}</button>
        ))}
      </div>
      {!shown.length && <p className="empty">{rows.length ? "No results for this game yet." : "No results yet. Finish a game and it will show up here."}</p>}
      {days.map((d) => (
        <section key={d} className="day">
          <h2>{longDate(d)}</h2>
          <ul>
            {shown.filter((r) => r.puzzleDate === d).map((r) => (
              <li key={r.id} style={{ "--c": gameById.get(r.game)?.color } as React.CSSProperties}>
                <span className="dot" aria-hidden />
                <span className="rname">{gameById.get(r.game)?.name ?? r.game}</span>
                <span className="rsum">{r.summary}{r.percentile !== null && ` · better than ${r.percentile}%`}</span>
                <span className="rdev">{r.device}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
