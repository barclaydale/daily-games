export type Game = { id: string; name: string; blurb: string; url: string; glyph: string; color: string; tz?: string };

// `tz` is set when the game rolls over at a fixed time zone's midnight;
// the others follow the player's own clock.
export const GAMES: Game[] = [
  { id: "krillion", name: "Krillion", blurb: "Seven prompts. Rarer answers dive deeper.", url: "https://krillion.io/", glyph: "🦐", color: "#e0527f", tz: "America/New_York" },
  { id: "connections", name: "Connections", blurb: "Sort sixteen words into four groups.", url: "https://www.nytimes.com/games/connections", glyph: "🟪", color: "#8d7ae0" },
  { id: "minutecryptic", name: "Minute Cryptic", blurb: "One cryptic crossword clue.", url: "https://www.minutecryptic.com/", glyph: "💡", color: "#d9932b" },
  { id: "chainle", name: "Chainle", blurb: "Find the word in the middle, five times.", url: "https://chainle.io/", glyph: "🔗", color: "#2f8fb8" },
  { id: "wordle", name: "Wordle", blurb: "Six tries at a five-letter word.", url: "https://www.nytimes.com/games/wordle/index.html", glyph: "🟩", color: "#4f9a56" },
];
export const gameById = new Map(GAMES.map((g) => [g.id, g]));

export const todayFor = (g: Game, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: g.tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export type Row = { id: number; game: string; puzzleDate: string; score: number; maxScore: number | null; won: boolean | null; summary: string; device: string | null };
