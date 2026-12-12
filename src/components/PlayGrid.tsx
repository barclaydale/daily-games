"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { GAMES, TO_TRY, todayFor, type Row } from "@/lib/games";

// Dates depend on the visitor's clock, so "done" is decided in the browser.
// The minute tick also un-greys cards when a game rolls over.
const subscribe = (cb: () => void) => { const t = setInterval(cb, 30000); return () => clearInterval(t); };
const minute = () => Math.floor(Date.now() / 60000);
// A Home Screen web app on iOS runs without Safari extensions, so the script can't save scores there.
const noop = () => () => {};
const homeScreenApp = () => !!(navigator as { standalone?: boolean }).standalone;

export default function PlayGrid({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const now = useSyncExternalStore(subscribe, minute, () => 0);
  const standalone = useSyncExternalStore(noop, homeScreenApp, () => false);

  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => { document.removeEventListener("visibilitychange", refresh); window.removeEventListener("pageshow", refresh); };
  }, [router]);

  const cards = GAMES.map((g) => ({
    g, done: now ? rows.find((r) => r.game === g.id && r.puzzleDate === todayFor(g, new Date(now * 60000))) : undefined,
  }));
  const n = cards.filter((c) => c.done).length;

  return (
    <>
      {standalone && <p className="warn">Scores aren&apos;t saved from the Home Screen app. Open this site in Safari to play. <a href="/setup">Why?</a></p>}
      <p className="lede">{!now ? " " : n === GAMES.length ? "All done for today." : `${n} of ${GAMES.length} done today`}</p>
      <div className="grid">
        {cards.map(({ g, done }) => (
          <a key={g.id} href={g.url} target="_blank" rel="noopener" className={done ? "card done" : "card"} data-game={g.id}
            style={{ "--c": g.color } as React.CSSProperties}>
            <span className="glyph" aria-hidden>{g.glyph}</span>
            <span className="name">{g.name}</span>
            <span className="blurb">{done ? done.summary + (done.percentile !== null ? ` · better than ${done.percentile}%` : "") : g.blurb}</span>
            <span className="state">{done ? "Done ✓" : "Play →"}</span>
          </a>
        ))}
      </div>
      <section className="try">
        <h2>Games to try</h2>
        {standalone && <p className="warn">Scores aren&apos;t saved from the Home Screen app. Open this site in Safari to play. <a href="/setup">Why?</a></p>}
      <p className="lede">Scores aren&apos;t recorded for these.</p>
        <ul>
          {TO_TRY.map((g) => (
            <li key={g.name}><a href={g.url} target="_blank" rel="noopener"><b>{g.name}</b><span>{g.blurb}</span></a></li>
          ))}
        </ul>
      </section>
    </>
  );
}
