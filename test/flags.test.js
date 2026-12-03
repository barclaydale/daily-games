const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const load = import("../src/lib/flags.mjs");

test("197 unique flags, each with an image", async () => {
  const { FLAGS } = await load;
  assert.equal(FLAGS.length, 197);
  assert.equal(new Set(FLAGS.map((f) => f.code)).size, 197);
  for (const f of FLAGS) assert.ok(fs.existsSync(path.join(__dirname, "../public/flags", f.code + ".svg")), f.code);
});

test("every name is accepted, and only for its own flag", async () => {
  const { FLAGS, checkAnswer, normalize } = await load;
  assert.equal(new Set(FLAGS.map((f) => normalize(f.name))).size, 197);
  for (const f of FLAGS) {
    assert.equal(checkAnswer(f.code, f.name), "right", f.name);
    for (const g of FLAGS) if (g !== f) assert.ok(["wrong", "twin"].includes(checkAnswer(f.code, g.name)), `${g.name} for ${f.name}`);
  }
});

test("spellings, typos and lookalikes", async () => {
  const { checkAnswer: c } = await load;
  for (const [code, s] of [["us", "USA"], ["gb", "the UK"], ["ci", "Côte d'Ivoire"], ["kn", "St. Kitts & Nevis"], ["st", "sao tome and principe"], ["vc", "St Vincent and the Grenadines"], ["gm", "The Gambia"], ["gw", "guinea bissau"], ["tr", "Türkiye"], ["cd", "the democratic republic of the congo"]])
    assert.equal(c(code, s), "right", s);
  assert.equal(c("kz", "Kazakstan"), "typo");
  assert.equal(c("br", "Brazli"), "typo");
  for (const [code, s] of [["gm", "Zambia"], ["ng", "Niger"], ["dm", "Dominican Republic"], ["ie", "Iceland"], ["cd", "congo"], ["fr", "   "], ["fr", "Germany"]])
    assert.equal(c(code, s), "wrong", s);
  assert.equal(c("td", "Romania"), "twin");
  assert.equal(c("mc", "indonesia"), "twin");
});

test("hints reveal one letter at a time across words", async () => {
  const { hintWords: h, letterCount } = await load;
  const show = (n, k) => h(n, k).map((w) => w.map((c) => c ?? "_").join("")).join(" ");
  assert.equal(show("Sri Lanka", 1), "S__ _____");
  assert.equal(show("Sri Lanka", 4), "Sri L____");
  assert.equal(show("Guinea-Bissau", 7), "Guinea-B_____");
  assert.equal(letterCount("São Tomé and Príncipe"), 18);
});

test("choices: four distinct, include the answer, never lookalikes together", async () => {
  const { FLAGS, choicesFor, twinOf } = await load;
  for (let n = 0; n < 20; n++) for (const f of FLAGS) {
    const c = choicesFor(f.code);
    assert.equal(new Set(c).size, 4);
    assert.ok(c.includes(f.code));
    assert.ok(!c.includes(twinOf(f.code)));
  }
});

test("pools", async () => {
  const { poolCodes, withAnswers } = await load;
  const a = (flag, ...rs) => rs.map((correct) => ({ flag, correct }));
  const s = withAnswers({}, [...a("fr", false), ...a("de", false, true), ...a("it", false, true, true, true), ...a("es", true, false), ...a("pt", true)]);
  assert.equal(poolCodes("all", s).length, 197);
  assert.equal(poolCodes("never", s).length, 192);
  assert.deepEqual(poolCodes("last3", s).sort(), ["de", "es", "fr"]);
  assert.deepEqual(poolCodes("last1", s).sort(), ["es", "fr"]);
  assert.deepEqual(s.it, { total: 4, correct: 3, hinted: 0, recent: [true, true, true], recentHints: [0, 0, 0] });
});

test("right with hints: only when the latest try was right and used hints", async () => {
  const { poolCodes, withAnswers } = await load;
  const a = (flag, correct, hints) => ({ flag, correct, hints });
  const s = withAnswers({}, [a("fr", true, 2), a("de", true, 1), a("de", true, 0), a("it", false, 3), a("es", true, 4), a("es", false, 0), a("pt", true, 0), a("se", false, 0), a("se", true, 1)]);
  assert.deepEqual(poolCodes("hints", s).sort(), ["fr", "se"]);
  assert.deepEqual(poolCodes("hints3", s).sort(), ["de", "es", "fr", "se"]);
  const old = withAnswers({}, [a("nl", true, 1), a("nl", true, 0), a("nl", false, 0), a("nl", true, 0)]);
  assert.deepEqual(poolCodes("hints3", old), []);
  assert.deepEqual(s.de, { total: 2, correct: 2, hinted: 1, recent: [true, true], recentHints: [0, 1] });
  assert.equal(s.it.hinted, 0);
});

test("lookalike tips name real flags, once per pair", async () => {
  const { FLAGS, flagByCode, lookalikes, twinOf, tipFor, findFlag } = await load;
  for (const f of FLAGS) {
    const l = lookalikes(f.code);
    assert.equal(new Set(l.map((x) => x.code)).size, l.length);
    for (const x of l) assert.ok(flagByCode.has(x.code) && x.tip && x.code !== f.code);
    if (twinOf(f.code)) assert.ok(tipFor(f.code, twinOf(f.code)));
    assert.ok(f.area);
  }
  assert.equal(findFlag("burma"), "mm");
  assert.equal(findFlag("nowhere"), undefined);
});
