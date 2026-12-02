const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const makeReaders = new Function(fs.readFileSync(path.join(__dirname, "../src/userscript/readers.js"), "utf8") + "; return makeReaders;")();
const store = (o) => { const k = Object.keys(o); return { length: k.length, key: (i) => k[i], getItem: (x) => (x in o ? (typeof o[x] === "string" ? o[x] : JSON.stringify(o[x])) : null) }; };
const read = (g, o) => makeReaders(store(o))[g]();
const D = "2026-11-29";

test("wordle: captured loss, a win, and skips unfinished or archive games", () => {
  // First entry is a real state captured from the site.
  const lost = { puzzleId: "4903", data: { boardState: ["crane", "moist", "pudgy", "fable", "vixen", "whack"], currentRowIndex: 6, status: "FAIL", hardMode: false, isPlayingArchive: false }, schemaVersion: "0.53.1", timestamp: 1795932996, printDate: D };
  const st = (o, d) => ({ ...lost, printDate: d, data: { ...lost.data, ...o } });
  const r = read("wordle", { "games-state-wordleV2/ANON": { states: [lost, st({ status: "WIN", boardState: ["crane", "moist", "pudgy", "", "", ""] }, "2026-11-28"), st({ status: "IN_PROGRESS" }, "2026-11-27"), st({ status: "WIN", isPlayingArchive: true }, "2026-01-01")] } });
  assert.deepEqual(r.map((x) => [x.puzzleDate, x.summary, x.won]), [[D, "X/6", false], ["2026-11-28", "3/6", true]]);
  assert.match(r[0].playedAt, /^2026-11-29T/);
});
test("connections: perfect, mistakes, loss, unfinished", () => {
  const s = (d, o) => ({ printDate: d, timestamp: 1795932996, data: { guesses: [], solvedCategories: [], isPlayingArchive: false, ...o } });
  const r = read("connections", { "games-state-connections/ANON": { states: [
    s(D, { puzzleComplete: true, puzzleWon: true, mistakes: 0 }), s("2026-11-28", { puzzleComplete: true, puzzleWon: true, mistakes: 1 }),
    s("2026-11-27", { puzzleComplete: true, puzzleWon: false, mistakes: 4, solvedCategories: [{}, {}] }), s("2026-11-26", { puzzleComplete: false, mistakes: 2 })] } });
  assert.deepEqual(r.map((x) => x.summary), ["Perfect", "1 mistake", "Lost · 2 groups"]);
});
test("krillion: history, with and without an account prefix", () => {
  const h = { [D]: { dayNumber: 137, score: 310, tiers: ["a", "b", "miss", "c", "d", "e", "f"], results: [] }, junk: {} };
  for (const k of ["krillion:stats:v1", "krillion:account:abc:krillion:stats:v1"])
    assert.deepEqual(read("krillion", { [k]: { history: h } }).map((x) => [x.puzzleDate, x.score, x.summary]), [[D, 310, "310 m · 6/7 answered"]]);
});
test("chainle: sums five rounds once per day, skips partial and archive games", () => {
  const P = "chainle:numberbatch-five-rounds-v1:";
  const g = (day, pts) => ({ day, at: 4, updatedAt: 1795932996000, rounds: pts.map((p) => ({ key: "k", result: p === null ? null : { guess: "a", points: p, connections: [] } })) });
  const r = read("chainle", { [P + "today"]: g(D, [1000, 900, 800, 700, 600]), [P + "today:" + D]: g(D, [1000, 900, 800, 700, 600]), [P + "today:2026-11-28"]: g("2026-11-28", [1, 2, 3, null, null]), [P + "archive:2026-11-01"]: g("2026-11-01", [1, 1, 1, 1, 1]) });
  assert.deepEqual(r.map((x) => [x.puzzleDate, x.score, x.summary]), [[D, 4000, "4,000 pts"]]);
});
test("minute cryptic: hints, letters and time", () => {
  const r = read("minutecryptic", { "mc-daily-solves-2": { [D]: { ds: D, h: ["HINT", "LETTER", "HINT"], ct: "2026-11-29T12:00:00Z", ts: 94 }, "2026-11-28": { ds: "2026-11-28" } } });
  assert.deepEqual(r.map((x) => [x.score, x.summary]), [[3, "2 hints · 1 letter · 1:34"], [0, "No help"]]);
});
test("missing or corrupt storage gives nothing", () => {
  for (const g of ["wordle", "connections", "krillion", "chainle", "minutecryptic"]) {
    assert.deepEqual(read(g, {}), []);
    assert.deepEqual(read(g, { "games-state-wordleV2/ANON": "{", "games-state-connections/ANON": "null", "krillion:stats:v1": "[]", "chainle:numberbatch-five-rounds-v1:today": "x", "mc-daily-solves-2": "[]" }), []);
  }
});

test("timeguessr: daily only, dated by number, photos dropped", () => {
  const g = { mode: "daily", score: 41250, playArray: [{ URL: "x" }], roundResults: [1, 2, 3, 4, 5], dailyNumber: "1278", archive: null };
  const r = (o) => makeReaders(store({}), store({ tg_final_score: { ...g, ...o } })).timeguessr();
  assert.deepEqual([r({})[0].puzzleDate, r({})[0].summary, "playArray" in r({})[0].raw], [D, "41,250 / 50,000", false]);
  assert.equal(r({ dailyNumber: "1277" })[0].puzzleDate, "2026-11-28");
  for (const o of [{ mode: "play" }, { archive: "2026-11-01" }, { roundResults: [1] }, { dailyNumber: null }]) assert.deepEqual(r(o), []);
  assert.deepEqual(makeReaders(store({}), store({})).timeguessr(), []);
});
test("metazooa: win, loss, in progress, practice", () => {
  const r = (title, message, left) => makeReaders(store({}), store({}), {
    querySelectorAll: () => [{ textContent: "Metazooa" }, { textContent: title }],
    querySelector: (s) => ({ textContent: s.includes("remaining") ? left : message }) }).metazooa();
  assert.deepEqual(r("Animal #1218", "You win! The answer is x.", "(13 remaining)").map((x) => [x.puzzleDate, x.score, x.summary, x.won]), [["2026-11-30", 7, "7 guesses", true]]);
  assert.deepEqual(r("Animal #1217", "No more guesses. The answer is x.", "0 remaining").map((x) => [x.puzzleDate, x.summary, x.won]), [[D, "Not found", false]]);
  assert.deepEqual(r("Animal #1217", "Enter your next guess.", "(13 remaining)"), []);
  assert.deepEqual(r("Practice", "You win! The answer is x.", "(13 remaining)"), []);
});

test("krillion: percentile only for the dive on screen", () => {
  const h = { [D]: { dayNumber: 137, score: 310, tiers: Array(7).fill("a") }, "2026-11-28": { dayNumber: 136, score: 200, tiers: Array(7).fill("a") } };
  const r = (dive, text) => makeReaders(store({ "krillion:stats:v1": JSON.stringify({ history: h }) }), store({}), {
    querySelectorAll: (s) => [{ textContent: s === "span" ? dive : text }] }).krillion().map((x) => x.percentile);
  assert.deepEqual(r("Dive #137 complete", "better than 87% of today's players"), [87, null]);
  assert.deepEqual(r("Dive #137 complete", "better than 99.71% of today\u2019s players"), [99.71, null]);
  assert.deepEqual(r("Dive #137 complete", "loading"), [null, null]);
  assert.deepEqual(r("Play", "better than 87% of today's players"), [null, null]);
  assert.deepEqual(r("Dive #137 complete", "better than 87% of pack players"), [null, null]);
});

test("chainle: percentile from its saved standing, only for this play", () => {
  const P = "chainle:numberbatch-five-rounds-v1:today";
  const g = { day: D, at: 4, updatedAt: 1795932996000, rounds: [1000, 900, 800, 700, 600].map((points) => ({ key: "k", result: { guess: "a", points } })) };
  const r = (entry, day = D) => read("chainle", { [P]: g, "chainle:standing": { [day]: entry } })[0].percentile;
  const s = { total: 4000, players: 201, below: 175, buckets: [], counted: true, recorded: 4000 };
  const e = (o) => ({ guesses: "a,a,a,a,a", at: 1, standing: { ...s, ...o } });
  assert.equal(r(e({})), 87);
  assert.equal(r(e({ below: 0 })), 0);
  assert.equal(r(e({ below: 200 })), 100);
  for (const bad of [e({ players: 11, below: 3 }), e({ below: 201 }), e({ total: 3999 }), { ...e({}), guesses: "b,a,a,a,a" }, {}, null]) assert.equal(r(bad), null);
  assert.equal(r(e({}), "2026-11-28"), null);
  assert.equal(read("chainle", { [P]: g })[0].percentile, null);
});

test("thrice: share text, points per question, rank on the results page", () => {
  const r = (share, main = "") => makeReaders(store({}), store({}), {
    querySelector: (s) => s === "#main" ? { textContent: main } : share === null ? null : { getAttribute: () => share } }).thrice();
  // Captured from the site.
  const mixed = "Thrice Game #1249 → 9 points!\n🎲: 3️⃣2️⃣1️⃣❌3️⃣\nhttps://thricegame.com";
  const got = r(mixed, "You ranked in the top\n  21% of players today.")[0];
  assert.deepEqual([got.puzzleDate, got.score, got.summary, got.percentile, got.raw.points], [D, 9, "9/15 · 3 2 1 ✗ 3", 79, [3, 2, 1, 0, 3]]);
  assert.equal(r(mixed)[0].percentile, null);
  assert.deepEqual(r("Thrice Game #1250 → 0 points.\n🎲: ❌❌❌❌❌\nhttps://thricegame.com").map((x) => [x.puzzleDate, x.score, x.summary]), [["2026-11-30", 0, "0/15 · ✗ ✗ ✗ ✗ ✗"]]);
  assert.equal(r("Thrice Game #1249 → 1 point.\n🎲: ❌❌❌❌1️⃣")[0].score, 1);
  for (const bad of [null, "", "Thrice Game #1249 → 8 points!\n🎲: 3️⃣2️⃣1️⃣❌3️⃣", "Thrice Game #1249 → 3 points!\n🎲: 3️⃣"]) assert.deepEqual(r(bad), []);
});

test("raddle: scored like Raddle, unfinished and late archive plays skipped", () => {
  // Shape captured from the site; words aren't stored.
  const rung = (reveals) => ({ id: 0, active: false, status: "revealed", isRevealed: true, isClueShown: true, reveals });
  const g = (reveals, o = {}) => ({ name: "A → B", ladder: reveals.map(rung), movingDown: true, showFullLadder: true,
    startTime: "2026-12-02T04:02:48.588Z", completedAt: "2026-12-02T04:05:41.703Z", completionDetails: { lastSolvedRung: 10, lastSolvedDirection: "down" }, ...o });
  const r = read("raddle", {
    "raddle_2026-12-02": g([0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0]),
    "raddle_2026-12-01": g([0, 1, 0, 0, 1, 2, 0], { startTime: "2026-12-01T20:00:00Z", completedAt: "2026-12-01T20:10:05Z" }),
    "raddle_2026-11-30": g([0, 0, 0], { completedAt: null }),
    "raddle_2026-11-29": { ...g([0, 0, 0]), ladder: [rung(0), { ...rung(0), isRevealed: false }, rung(0)] },
    "raddle_2026-11-01": g([0, 0, 0], { completedAt: "2026-11-20T00:00:00Z" }),
    raddle_game_state_all: { completedAny: true },
  });
  assert.deepEqual(r.map((x) => [x.puzzleDate, x.score, x.maxScore, x.summary]), [
    ["2026-12-02", 50, 55, "90% · 1 answer shown · 2:53"],
    ["2026-12-01", 24, 35, "68% · 2 clues, 1 answer shown · 10:05"],
  ]);
});
