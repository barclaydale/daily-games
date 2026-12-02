// One reader per game. Each looks at the page's localStorage, sessionStorage or
// content and returns every finished daily puzzle there. Readers never write.
// Plain JS because this file is inlined into the userscript as is.
function makeReaders(ls, ss, doc) {
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const keys = () => Array.from({ length: ls.length }, (_, i) => ls.key(i)).filter(Boolean);
  const json = (k) => {
    try { return JSON.parse(ls.getItem(k)); } catch { return null; }
  };
  // Games that only show a puzzle number: count days from a known number and date.
  const dateFor = (n, n0, d0) => new Date(Date.parse(d0) + (n - n0) * 864e5).toISOString().slice(0, 10);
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
      // Only the finished screen has the percentile: shown once loaded, for that screen's dive.
      const shown = (sel, re) => {
        if (!doc) return null;
        for (const el of doc.querySelectorAll(sel)) { const m = re.exec(el.textContent.trim()); if (m) return Number(m[1]); }
        return null;
      };
      const dive = shown("span", /^Dive #(\d+) complete$/i);
      const better = shown("p", /^better than (\d+(?:\.\d+)?)% of today.s players$/i);
      // Signed-in copies of the same key carry an account prefix.
      for (const k of keys().filter((k) => k.endsWith("krillion:stats:v1"))) {
        const history = (json(k) || {}).history;
        for (const [date, r] of Object.entries(isObj(history) ? history : {})) {
          if (!DATE.test(date) || !isObj(r) || !Number.isInteger(r.score) || !Array.isArray(r.tiers) || r.tiers.length !== 7) continue;
          const hits = r.tiers.filter((t) => t !== "miss").length;
          const percentile = dive !== null && r.dayNumber === dive && better !== null && better <= 100 ? better : null;
          out.push({ game: "krillion", puzzleDate: date, score: r.score, maxScore: 700, won: null, playedAt: null, percentile,
            summary: r.score + " m · " + hits + "/7 answered", raw: r });
        }
      }
      return out;
    },

    chainle() {
      const PRE = "chainle:numberbatch-five-rounds-v1:today";
      const out = {};
      // Chainle saves its comparison with other players by date. Same checks and rounding as its own page.
      const standings = json("chainle:standing");
      const beat = (g, score) => {
        const e = isObj(standings) ? standings[g.day] : null;
        const s = isObj(e) && isObj(e.standing) ? e.standing : null;
        if (!s || e.guesses !== g.rounds.map((r) => r.result.guess || "").join(",") || s.total !== score) return null;
        if (!Number.isInteger(s.players) || !Number.isInteger(s.below) || s.players < 12 || s.below < 0 || s.below > s.players - 1) return null;
        return Math.floor((s.below / (s.players - 1)) * 100);
      };
      for (const k of keys().filter((k) => k === PRE || k.startsWith(PRE + ":"))) {
        const g = json(k);
        if (!isObj(g) || !DATE.test(g.day) || !Array.isArray(g.rounds) || g.rounds.length !== 5) continue;
        if (!g.rounds.every((r) => r && r.result && Number.isInteger(r.result.points))) continue;
        const pts = g.rounds.map((r) => r.result.points);
        const score = pts.reduce((a, b) => a + b, 0);
        out[g.day] = { game: "chainle", puzzleDate: g.day, score, maxScore: 5000, won: null, playedAt: iso(g.updatedAt || null), percentile: beat(g, score),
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

    // Lasts only as long as the tab, so it's picked up on the final score page.
    timeguessr() {
      let g = null;
      try { g = JSON.parse(ss.getItem("tg_final_score")); } catch { /* not finished */ }
      if (!isObj(g) || g.mode !== "daily" || g.archive || !Number.isInteger(g.score)) return [];
      const n = Number(g.dailyNumber);
      if (!Number.isInteger(n) || n < 1 || !Array.isArray(g.roundResults) || g.roundResults.length !== 5) return [];
      const { playArray, ...raw } = g; // photos aren't needed
      void playArray;
      return [{ game: "timeguessr", puzzleDate: dateFor(n, 1278, "2026-11-29"), score: g.score, maxScore: 50000, won: null, playedAt: null,
        summary: g.score.toLocaleString("en-US") + " / 50,000", raw }];
    },

    // Kept on Thrice's server: the share button carries the whole result once the game is over.
    // The rank is only on the results page, shown when the game is opened again.
    thrice() {
      const btn = doc.querySelector("[data-mobile-share-text]");
      const text = (btn && btn.getAttribute("data-mobile-share-text")) || "";
      const m = /^Thrice Game #(\d+) → (\d+) points?/.exec(text);
      const marks = text.match(/[123]\uFE0F?\u20E3|\u274C/g) || [];
      if (!m || marks.length !== 5) return [];
      const pts = marks.map((x) => Number(x[0]) || 0);
      const score = Number(m[2]);
      if (pts.reduce((a, b) => a + b, 0) !== score) return [];
      const main = doc.querySelector("#main");
      const top = /ranked in the top (\d+)% of players today/.exec(((main && main.textContent) || "").replace(/\s+/g, " "));
      const percentile = top && Number(top[1]) <= 100 ? 100 - Number(top[1]) : null;
      return [{ game: "thrice", puzzleDate: dateFor(Number(m[1]), 1249, "2026-11-29"), score, maxScore: 15, won: null, playedAt: null, percentile,
        summary: score + "/15 · " + pts.map((p) => p || "✗").join(" "), raw: { number: Number(m[1]), points: pts, top: top ? Number(top[1]) : null } }];
    },

    // One key per puzzle date. Scored as Raddle scores it: 5 points a rung with no help, 2 after
    // showing the clue, 0 after showing the answer. A past puzzle finished later isn't a daily play.
    raddle() {
      const out = [];
      for (const k of keys()) {
        const m = /^raddle_(\d{4}-\d{2}-\d{2})$/.exec(k);
        const g = m && json(k);
        if (!isObj(g) || !Array.isArray(g.ladder) || g.ladder.length < 3) continue;
        const done = Date.parse(g.completedAt);
        if (isNaN(done) || done > Date.parse(m[1]) + 30 * 36e5) continue;
        if (!g.ladder.every((r) => isObj(r) && r.isRevealed === true)) continue;
        const reveals = g.ladder.map((r) => (Number.isInteger(r.reveals) && r.reveals > 0 ? r.reveals : 0));
        const score = reveals.reduce((a, r) => a + (r === 0 ? 5 : r === 1 ? 2 : 0), 0);
        const max = g.ladder.length * 5;
        const clues = reveals.filter((r) => r === 1).length, answers = reveals.filter((r) => r > 1).length;
        const secs = Math.round((done - Date.parse(g.startTime)) / 1000);
        const help = [clues && plural(clues, "clue"), answers && plural(answers, "answer")].filter(Boolean).join(", ");
        out.push({ game: "raddle", puzzleDate: m[1], score, maxScore: max, won: null, playedAt: iso(done),
          summary: Math.floor((score / max) * 100) + "% · " + (help ? help + " shown" : "no help") + (secs > 0 && secs < 3 * 3600 ? " · " + Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0") : ""),
          raw: { reveals, startTime: g.startTime, completedAt: g.completedAt, completionDetails: g.completionDetails } });
      }
      return out;
    },

    // Kept on Metazooa's server, so this reads the finished page. A hint costs 3 guesses.
    metazooa() {
      const text = (sel) => ((doc.querySelector(sel) || {}).textContent || "").trim();
      const num = Array.from(doc.querySelectorAll("h1,h2,h3")).map((h) => /^Animal #(\d+)$/.exec(h.textContent.trim())).find(Boolean);
      const left = /^\(?(\d+) remaining\)?$/.exec(text('[data-testid="guesses-remaining"]'));
      const message = text('[data-testid="message"]');
      const won = /^You win!/.test(message);
      if (!num || !left || (!won && !/^No more guesses/.test(message))) return [];
      const used = 20 - Number(left[1]);
      const puzzleDate = dateFor(Number(num[1]), 1217, "2026-11-29");
      return [{ game: "metazooa", puzzleDate, score: used, maxScore: 20, won, playedAt: null,
        summary: won ? used + (used === 1 ? " guess" : " guesses") : "Not found", raw: { number: Number(num[1]), message, remaining: Number(left[1]) } }];
    },
  };
}
