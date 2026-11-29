// One reader per game. Each takes the page's localStorage and returns every
// finished daily puzzle found there. Readers only read; they never write.
// Plain JS because this file is inlined into the userscript as is.
function makeReaders(ls) {
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const keys = () => Array.from({ length: ls.length }, (_, i) => ls.key(i)).filter(Boolean);
  const json = (k) => {
    try { return JSON.parse(ls.getItem(k)); } catch { return null; }
  };
  const iso = (t) => {
    if (t == null) return null;
    const d = new Date(t);
    return isNaN(d) ? null : d.toISOString();
  };
  const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  const states = (prefix) =>
    keys()
      .filter((k) => k.startsWith(prefix))
      .flatMap((k) => { const s = json(k); return s && Array.isArray(s.states) ? s.states : []; })
      .filter((s) => isObj(s) && DATE.test(s.printDate) && isObj(s.data) && !s.data.isPlayingArchive);

  return {
    krillion() {
      const out = [];
      // Signed-in copies of the same key carry an account prefix.
      for (const k of keys().filter((k) => k.endsWith("krillion:stats:v1"))) {
        const history = (json(k) || {}).history;
        for (const [date, r] of Object.entries(isObj(history) ? history : {})) {
          if (!DATE.test(date) || !isObj(r) || !Number.isInteger(r.score) || !Array.isArray(r.tiers) || r.tiers.length !== 7) continue;
          const hits = r.tiers.filter((t) => t !== "miss").length;
          out.push({ game: "krillion", puzzleDate: date, score: r.score, maxScore: 700, won: null, playedAt: null,
            summary: r.score + " m · " + hits + "/7 answered", raw: r });
        }
      }
      return out;
    },

    chainle() {
      const PRE = "chainle:numberbatch-five-rounds-v1:today";
      const out = {};
      for (const k of keys().filter((k) => k === PRE || k.startsWith(PRE + ":"))) {
        const g = json(k);
        if (!isObj(g) || !DATE.test(g.day) || !Array.isArray(g.rounds) || g.rounds.length !== 5) continue;
        if (!g.rounds.every((r) => r && r.result && Number.isInteger(r.result.points))) continue;
        const pts = g.rounds.map((r) => r.result.points);
        const score = pts.reduce((a, b) => a + b, 0);
        out[g.day] = { game: "chainle", puzzleDate: g.day, score, maxScore: 5000, won: null, playedAt: iso(g.updatedAt || null),
          summary: score.toLocaleString("en-US") + " pts", raw: g };
      }
      return Object.values(out);
    },

    wordle() {
      return states("games-state-wordleV2/")
        .filter((s) => s.data.status === "WIN" || s.data.status === "FAIL")
        .map((s) => {
          const won = s.data.status === "WIN";
          const n = (s.data.boardState || []).filter(Boolean).length;
          return { game: "wordle", puzzleDate: s.printDate, score: n, maxScore: 6, won, playedAt: iso(s.timestamp * 1000),
            summary: (won ? n : "X") + "/6" + (s.data.hardMode ? " hard mode" : ""), raw: s };
        });
    },

    connections() {
      return states("games-state-connections/")
        .filter((s) => s.data.puzzleComplete === true)
        .map((s) => {
          const won = s.data.puzzleWon === true;
          const m = Number.isInteger(s.data.mistakes) ? s.data.mistakes : (s.data.guesses || []).filter((g) => !g.correct).length;
          const groups = (s.data.solvedCategories || []).length;
          return { game: "connections", puzzleDate: s.printDate, score: m, maxScore: 4, won, playedAt: iso(s.timestamp * 1000),
            summary: won ? (m === 0 ? "Perfect" : plural(m, "mistake")) : "Lost" + (groups < 4 ? " · " + plural(groups, "group") : ""), raw: s };
        });
    },

    minutecryptic() {
      const all = json("mc-daily-solves-2");
      return Object.entries(isObj(all) ? all : {})
        .filter(([date, r]) => DATE.test(date) && isObj(r))
        .map(([date, r]) => {
          const help = Array.isArray(r.h) ? r.h : [];
          const hints = help.filter((h) => h === "HINT").length;
          const letters = help.filter((h) => h === "LETTER").length;
          const parts = [];
          if (hints) parts.push(plural(hints, "hint"));
          if (letters) parts.push(plural(letters, "letter"));
          if (!parts.length) parts.push("No help");
          if (typeof r.ts === "number") parts.push(Math.floor(r.ts / 60) + ":" + String(r.ts % 60).padStart(2, "0"));
          return { game: "minutecryptic", puzzleDate: date, score: help.length, maxScore: null, won: true, playedAt: iso(r.ct),
            summary: parts.join(" · "), raw: r };
        });
    },
  };
}
