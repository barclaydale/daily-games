export type Game = { id: string; name: string; blurb: string; url: string; glyph: string; color: string; tz?: string };

// `tz` is set when the game rolls over at a fixed time zone's midnight;
// the others follow the player's own clock.
export const GAMES: Game[] = [
  { id: "krillion", name: "Krillion", blurb: "Seven prompts. Rarer answers dive deeper.", url: "https://krillion.io/", glyph: "🦐", color: "#e0527f", tz: "America/New_York" },
  { id: "connections", name: "Connections", blurb: "Sort sixteen words into four groups.", url: "https://www.nytimes.com/games/connections", glyph: "🟪", color: "#8d7ae0" },
  { id: "minutecryptic", name: "Minute Cryptic", blurb: "One cryptic crossword clue.", url: "https://www.minutecryptic.com/", glyph: "💡", color: "#d9932b" },
  { id: "chainle", name: "Chainle", blurb: "Find the word in the middle, five times.", url: "https://chainle.io/", glyph: "🔗", color: "#2f8fb8" },
  { id: "wordle", name: "Wordle", blurb: "Six tries at a five-letter word.", url: "https://www.nytimes.com/games/wordle/index.html", glyph: "🟩", color: "#4f9a56" },
  { id: "timeguessr", name: "TimeGuessr", blurb: "Guess where and when five photos were taken.", url: "https://timeguessr.com/play?mode=daily", glyph: "📷", color: "#b5703c", tz: "America/Denver" },
  { id: "metazooa", name: "Metazooa", blurb: "Find the mystery animal in twenty guesses.", url: "https://metazooa.com/play/daily", glyph: "🐾", color: "#3c9c8c", tz: "UTC" },
  { id: "thrice", name: "Thrice", blurb: "Five trivia questions, three clues each.", url: "https://thrice.geekswhodrink.com/", glyph: "🎲", color: "#c9a227", tz: "America/New_York" },
  // A new Raddle goes up about 02:00 UTC (9 PM Eastern), dated the next day.
  { id: "raddle", name: "Raddle", blurb: "Get from one word to another, clue by clue.", url: "https://raddle.quest/", glyph: "🪜", color: "#7a5cc4", tz: "Etc/GMT+2" },
];

// Shown under the cards. Links only: nothing is recorded for these.
export const TO_TRY: { name: string; blurb: string; url: string }[] = [
  { name: "Immaculate Grid", blurb: "Fill a 3×3 grid with athletes. Rarer is better.", url: "https://www.sports-reference.com/immaculate-grid/" },
  { name: "Strands", blurb: "A themed word search from the NYT.", url: "https://www.nytimes.com/games/strands" },
  { name: "Clues by Sam", blurb: "Work out who's guilty with pure logic.", url: "https://cluesbysam.com/" },
  { name: "Parseword", blurb: "Cryptic wordplay, piece by piece.", url: "https://www.parseword.com/" },
  { name: "Bracket City", blurb: "Clues nested inside clues.", url: "https://www.theatlantic.com/games/bracket-city/" },
  { name: "Contexto", blurb: "Guess by closeness in meaning.", url: "https://contexto.me/" },
  { name: "Semantle", blurb: "Closeness in meaning, but harder.", url: "https://semantle.com/" },
  { name: "Linxicon", blurb: "Link two words through related ones.", url: "https://linxicon.com/" },
  { name: "Waffle", blurb: "Swap letters to fix a crossing grid.", url: "https://wafflegame.net/daily" },
  { name: "Quordle", blurb: "Four five-letter words at once.", url: "https://www.merriam-webster.com/games/quordle/" },
  { name: "Squaredle", blurb: "Find every word in a letter grid.", url: "https://squaredle.app/" },
];

export const gameById = new Map(GAMES.map((g) => [g.id, g]));

export const todayFor = (g: Game, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: g.tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export type Row = { id: number; game: string; puzzleDate: string; score: number; maxScore: number | null; won: boolean | null; summary: string; percentile: number | null; device: string | null };
