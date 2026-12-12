import { readFileSync } from "node:fs";
import path from "node:path";

const VERSION = "1.6.0";
const src = (f: string) => readFileSync(path.join(process.cwd(), "src/userscript", f), "utf8");

export async function GET(req: Request) {
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const origin = process.env.VERCEL_ENV === "production" && prod ? `https://${prod}` : new URL(req.url).origin;
  const header = `// ==UserScript==
// @name         Daily Games
// @namespace    daily-games
// @version      ${VERSION}
// @description  Records finished daily puzzles to Daily Games
// @match        ${origin}/*
// @match        https://krillion.io/*
// @match        https://www.krillion.io/*
// @match        https://chainle.io/*
// @match        https://www.chainle.io/*
// @match        https://minutecryptic.com/*
// @match        https://www.minutecryptic.com/*
// @match        https://timeguessr.com/*
// @match        https://www.timeguessr.com/*
// @match        https://metazooa.com/*
// @match        https://www.metazooa.com/*
// @match        https://thrice.geekswhodrink.com/*
// @match        https://raddle.quest/*
// @match        https://www.raddle.quest/*
// @match        https://www.nytimes.com/games/*
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
// @connect      ${new URL(origin).hostname}
// @updateURL    ${origin}/daily-games.user.js
// @downloadURL  ${origin}/daily-games.user.js
// @run-at       document-idle
// @inject-into  content
// @noframes
// ==/UserScript==
`;
  const main = src("main.js").replace("__ORIGIN__", origin).replace("__VERSION__", VERSION);
  return new Response(`${header}\n${src("readers.js")}\n${main}`, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
