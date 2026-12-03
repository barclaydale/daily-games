// Quiz rules, kept free of React and the database so they can be tested directly.
import { LIST } from "./flag-list.mjs";

export const FLAGS = LIST.map(([code, name, region, area]) => ({ code, name, region, area }));
export const flagByCode = new Map(FLAGS.map((f) => [f.code, f]));
export const QUIZ_SIZE = 10;

// Flags too alike to tell apart: never options together, and a typed mix-up gets another go.
const TWINS = [["td", "ro"], ["id", "mc"]];
export const twinOf = (code) => TWINS.find((t) => t.includes(code))?.find((c) => c !== code);

// Flags people mix up, and how each one differs. Every pair is listed once.
const LOOKALIKES = [
  ["td", "ro", "Chad's blue is slightly darker than Romania's."],
  ["id", "mc", "Both are red over white. Indonesia's flag is wider, Monaco's is closer to square."],
  ["id", "pl", "Indonesia has red on top. Poland has white on top."],
  ["mc", "pl", "Monaco has red on top. Poland has white on top."],
  ["ie", "ci", "Ireland starts with green at the pole. Ivory Coast starts with orange."],
  ["ie", "it", "Ireland ends in orange. Italy ends in red."],
  ["nl", "lu", "The Netherlands has a darker blue. Luxembourg's is sky blue."],
  ["au", "nz", "Australia has white stars and a large one under the Union Jack. New Zealand has four red stars."],
  ["si", "sk", "Slovenia's shield shows a mountain with three stars. Slovakia's shows a double cross on three hills."],
  ["ru", "si", "Slovenia has a shield. Russia has plain stripes."],
  ["ru", "sk", "Slovakia has a shield. Russia has plain stripes."],
  ["co", "ec", "Ecuador has a coat of arms in the middle. Colombia has plain stripes."],
  ["co", "ve", "Colombia's yellow stripe is double height with no stars. Venezuela has equal stripes and an arc of stars."],
  ["ml", "gn", "Mali starts with green at the pole. Guinea starts with red."],
  ["ml", "sn", "Senegal has a green star in the middle. Mali has none."],
  ["hn", "sv", "Honduras has five stars in the middle. El Salvador has a round coat of arms with writing."],
  ["ni", "sv", "Both have a triangle emblem. El Salvador's has a green wreath around it. Nicaragua's doesn't."],
  ["at", "lv", "Austria has equal bright red stripes. Latvia is dark red with a thin white stripe."],
  ["ye", "sy", "Yemen is red, white, black with no stars. Syria is green, white, black with three red stars."],
  ["eg", "ye", "Egypt has a gold eagle in the middle. Yemen has plain stripes."],
  ["eg", "iq", "Egypt has a gold eagle in the middle. Iraq has green Arabic writing."],
  ["jo", "ps", "Jordan has a white star in the red triangle. Palestine has none."],
  ["sd", "ps", "Sudan's triangle is green and its top stripe red. Palestine's triangle is red and its top stripe black."],
  ["bh", "qa", "Bahrain is red with five white points. Qatar is maroon with nine and a much longer flag."],
  ["in", "ne", "India has a blue wheel in the middle. Niger has an orange disc."],
  ["no", "is", "Norway is a red flag with a blue cross. Iceland is a blue flag with a red cross."],
  ["dk", "ch", "Denmark's cross reaches the edges. Switzerland's doesn't, and its flag is square."],
  ["jp", "bd", "Japan is a red disc on white. Bangladesh is a red disc on green."],
  ["jp", "pw", "Japan is a red disc on white. Palau is a yellow disc on light blue."],
  ["tn", "tr", "Tunisia's crescent and star are red, inside a white disc. Turkey's are white, straight on the red."],
  ["us", "lr", "Liberia has one star and eleven stripes. The US has fifty stars and thirteen stripes."],
  ["us", "my", "Malaysia has a yellow crescent and star. The US has fifty white stars."],
  ["be", "de", "Belgium's stripes are upright. Germany's lie flat."],
  ["hu", "it", "Hungary's stripes lie flat. Italy's are upright."],
  ["hu", "bg", "Hungary is red, white, green from the top. Bulgaria is white, green, red."],
  ["it", "mx", "Mexico has an eagle eating a snake in the middle. Italy is plain."],
  ["ga", "sl", "Gabon is green, yellow, blue. Sierra Leone is green, white, blue."],
  ["bo", "gh", "Bolivia has yellow in the middle with a coat of arms. Ghana has a black star in the yellow."],
  ["et", "bo", "Ethiopia has green on top and a star on a blue disc. Bolivia has red on top."],
  ["lt", "mm", "Lithuania is plain stripes. Myanmar has a large white star."],
  ["cm", "sn", "Cameroon's middle stripe is red with a yellow star. Senegal's is yellow with a green star."],
  ["ar", "hn", "Argentina has a yellow sun in the middle. Honduras has five blue stars."],
  ["ar", "gt", "Argentina's stripes lie flat. Guatemala's are upright."],
  ["md", "ro", "Moldova has an eagle coat of arms in the middle. Romania is plain."],
  ["ad", "md", "Andorra's arms are a four-part shield. Moldova's are an eagle."],
  ["ad", "ro", "Andorra has a four-part shield in the middle. Romania is plain."],
  ["ws", "tw", "Samoa has five stars in the blue corner. Taiwan has a white sun."],
  ["ae", "kw", "The UAE has an upright red band at the pole. Kuwait has a black shape with slanted ends."],
  ["ly", "af", "Libya's stripes lie flat and it has a crescent and star. Afghanistan's are upright with a white emblem."],
  ["fr", "nl", "France's stripes are upright. The Netherlands' lie flat."],
  ["cr", "th", "Costa Rica has blue outside and red in the middle. Thailand has red outside and blue in the middle."],
  ["mr", "pk", "Mauritania has yellow symbols and red bands. Pakistan has white symbols and a white band."],
  ["cz", "pl", "The Czech flag has a blue triangle. Poland's is plain."],
  ["cz", "ph", "The Czech triangle is blue. The Philippines' is white with a sun and three stars."],
  ["pe", "ca", "Peru has no leaf. Canada has a red maple leaf."],
  ["cg", "tz", "Congo has a yellow diagonal between green and red. Tanzania has a black one between green and blue."],
  ["fi", "gr", "Finland is one blue cross on white. Greece has stripes and a cross in the corner."],
  ["se", "ua", "Sweden has a yellow cross. Ukraine is blue over yellow."],
];

/** Flags easily taken for this one, with how to tell them apart. */
export const lookalikes = (code) =>
  LOOKALIKES.filter((l) => l[0] === code || l[1] === code).map(([a, b, tip]) => ({ code: a === code ? b : a, tip }));

export const tipFor = (a, b) => lookalikes(a).find((l) => l.code === b)?.tip;

const ALIASES = {
  ae: ["uae", "emirates"], ag: ["antigua"], ba: ["bosnia"], bn: ["brunei darussalam"], cd: ["dr congo", "drc", "congo kinshasa", "democratic republic of congo", "zaire"],
  cf: ["car"], cg: ["congo", "congo brazzaville", "republic of congo"], ci: ["cote divoire"], cn: ["peoples republic of china", "prc"], cv: ["cabo verde"],
  cz: ["czech republic"], fm: ["federated states of micronesia"], gb: ["uk", "great britain", "britain"], gm: ["the gambia"], gw: ["guinea bissau"], ie: ["republic of ireland"],
  kn: ["st kitts"], kp: ["dprk"], kr: ["korea", "republic of korea"], la: ["lao"], mk: ["macedonia"], mm: ["burma"], nl: ["holland"], pg: ["png"], ps: ["state of palestine"],
  ru: ["russian federation"], st: ["sao tome"], sy: ["syrian arab republic"], sz: ["swaziland"], tl: ["east timor"], tr: ["turkiye"], tt: ["trinidad"], tw: ["republic of china", "roc"],
  us: ["usa", "us", "america", "united states of america"], va: ["vatican", "holy see"], vc: ["st vincent"],
};

export const normalize = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/['’.]/g, "").replace(/[^a-z]+/g, " ").trim()
    .replace(/^the /, "").replace(/\bsaint\b/g, "st").replace(/ and | the /g, " ").replace(/ the /g, " ").replace(/ /g, "");

const ACCEPTED = new Map(FLAGS.map((f) => [f.code, [f.name, ...(ALIASES[f.code] ?? [])].map(normalize)]));

// Edit distance of at most one, counting swapped neighbours as one edit.
function nearlySame(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1)
    || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** The country a typed name belongs to, if it's a clear one. */
export const findFlag = (typed) => FLAGS.find((f) => ACCEPTED.get(f.code).includes(normalize(typed)))?.code;

/** "right", "typo" (accepted), "twin" (a near-identical flag) or "wrong". */
export function checkAnswer(code, typed) {
  const t = normalize(typed);
  if (!t) return "wrong";
  if (ACCEPTED.get(code).includes(t)) return "right";
  const exact = findFlag(t);
  if (exact) return twinOf(code) === exact ? "twin" : "wrong";
  const close = FLAGS.filter((f) => ACCEPTED.get(f.code).some((n) => n.length >= 5 && nearlySame(n, t)));
  return close.length === 1 && close[0].code === code ? "typo" : "wrong";
}

const isLetter = (c) => /\p{L}/u.test(c);
export const letterCount = (name) => [...name].filter(isLetter).length;

/** The name by word, with letters after the first `shown` as null. Spaces split words; hyphens stay. */
export function hintWords(name, shown) {
  let n = 0;
  return name.split(" ").map((w) => [...w].map((c) => (!isLetter(c) || n++ < shown ? c : null)));
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Four choices: two wrong ones from the same region, one from anywhere. */
export function choicesFor(code) {
  const me = flagByCode.get(code);
  const others = shuffle(FLAGS.filter((f) => f.code !== code && f.code !== twinOf(code)));
  const near = others.filter((f) => f.region === me.region).slice(0, 2);
  const any = others.find((f) => !near.includes(f) && !near.some((n) => twinOf(n.code) === f.code));
  return shuffle([me, ...near, any]).map((f) => f.code);
}

export const POOLS = [
  { id: "all", name: "All flags", test: () => true },
  { id: "never", name: "Never done", test: (s) => !s },
  { id: "last3", name: "Wrong in last 3 tries", test: (s) => !!s && s.recent.includes(false) },
  { id: "last1", name: "Wrong last time", test: (s) => !!s && s.recent[0] === false },
  { id: "hints3", name: "Right with hints in last 3", test: (s) => !!s && s.recent.some((c, i) => c && s.recentHints[i] > 0) },
  { id: "hints", name: "Right with hints last time", test: (s) => !!s && s.recent[0] === true && s.recentHints[0] > 0 },
];
/** `stats` maps code to { total, correct, hinted: right with hints, recent and recentHints: newest-first, up to 3 }. */
export const poolCodes = (id, stats) => {
  const p = POOLS.find((x) => x.id === id);
  return FLAGS.filter((f) => p.test(stats[f.code])).map((f) => f.code);
};

/** Adds answers not yet reflected in `stats`, oldest first. */
export function withAnswers(stats, answers) {
  const out = { ...stats };
  for (const a of answers) {
    const s = out[a.flag] ?? { total: 0, correct: 0, hinted: 0, recent: [], recentHints: [] };
    const hints = a.hints ?? 0;
    out[a.flag] = {
      total: s.total + 1,
      correct: s.correct + (a.correct ? 1 : 0),
      hinted: s.hinted + (a.correct && hints ? 1 : 0),
      recent: [a.correct, ...s.recent].slice(0, 3),
      recentHints: [hints, ...s.recentHints].slice(0, 3),
    };
  }
  return out;
}
