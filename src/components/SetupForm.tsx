"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Env = "ios" | "ios-app" | "desktop";
// iPadOS reports itself as a Mac, so touch support tells them apart.
function detect(): Env {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios) return "desktop";
  // Opened from a Home Screen web app: Safari extensions don't run there.
  const standalone = (navigator as { standalone?: boolean }).standalone || matchMedia("(display-mode: standalone)").matches;
  return standalone ? "ios-app" : "ios";
}
const noop = () => () => {};

export default function SetupForm() {
  const env = useSyncExternalStore(noop, detect, () => "desktop" as Env);
  const ios = env !== "desktop";
  const [script, setScript] = useState(false);
  const [key, setKey] = useState("");
  const [device, setDevice] = useState("");
  const [msg, setMsg] = useState("");
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const look = () => setScript(!!document.documentElement.dataset.dgScript);
    look();
    const t = setInterval(look, 500);
    const saved = () => { clearTimeout(waiting.current); setMsg("Connected. Finish a game and its score will appear on the Play tab."); };
    window.addEventListener("dg:saved", saved);
    return () => { clearInterval(t); clearTimeout(waiting.current); window.removeEventListener("dg:saved", saved); };
  }, []);

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Checking…");
    const r = await fetch("/api/connect", { method: "POST", headers: { Authorization: `Bearer ${key.trim()}` } }).catch(() => null);
    if (!r?.ok) return setMsg(r?.status === 401 ? "That key isn't right." : "Couldn't reach the site. Try again.");
    // The cookie is set either way, so the Flags quiz saves even without the script.
    if (!script) return setMsg("Flags quiz connected. Install the script above, reload, and connect again to record game scores.");
    const name = device.trim() || (ios ? (/iPad|Macintosh/.test(navigator.userAgent) ? "iPad" : "iPhone") : "Laptop");
    // A string detail crosses the userscript sandbox safely; objects may not.
    window.dispatchEvent(new CustomEvent("dg:key", { detail: JSON.stringify({ key: key.trim(), device: name }) }));
    waiting.current = setTimeout(() => setMsg("The script didn't answer. Check it's turned on and allowed on this site, reload, and try again."), 5000);
  }

  return (
    <>
      {env === "ios-app" && (
        <p className="warn">
          This is open as a Home Screen app, where Safari extensions don&apos;t run, so scores won&apos;t be saved.
          Open this site in Safari itself. To keep the Home Screen icon, add it again with <b>Open as Web App</b> turned off.
        </p>
      )}
      <ol className="steps">
        {ios ? (
          <li>
            <h2>Install the Userscripts extension</h2>
            <p>Get <a href="https://apps.apple.com/app/userscripts/id1463298887" target="_blank" rel="noopener">Userscripts</a> (free) from the App Store, then open it once.</p>
            <p>In <b>Settings → Apps → Safari → Extensions → Userscripts</b>, turn it on and set <b>All Websites</b> to <b>Allow</b>.
              (Or tap <b>ᴀA</b> or the puzzle-piece icon in Safari&apos;s address bar, choose <b>Manage Extensions</b>, turn Userscripts on and choose <b>Always Allow on Every Website</b>.)</p>
          </li>
        ) : (
          <li>
            <h2>Install Tampermonkey</h2>
            <p>Get it from <a href="https://www.tampermonkey.net/" target="_blank" rel="noopener">tampermonkey.net</a>. In Chrome, open its extension details and turn on <b>Allow User Scripts</b>.
              In Safari on a Mac, the free <a href="https://apps.apple.com/app/userscripts/id1463298887" target="_blank" rel="noopener">Userscripts</a> extension also works.</p>
          </li>
        )}
        <li>
          <h2>Install the script {script && <span className="ok">Installed ✓</span>}</h2>
          <p><a className="btn" href="/daily-games.user.js">Install script</a></p>
          {ios && !script && <p>On the page of code that opens, tap the puzzle-piece (or <b>ᴀA</b>) icon in the address bar, tap <b>Userscripts</b>, then tap <b>Install</b>. Come back here and reload.</p>}
          {!ios && !script && <p>Reload this page after installing.</p>}
        </li>
        <li>
          <h2>Connect this browser</h2>
          <form onSubmit={connect}>
            <label>Key <input type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} required /></label>
            <label>Device name <input value={device} onChange={(e) => setDevice(e.target.value)} maxLength={40} placeholder={ios ? "iPhone" : "Laptop"} /></label>
            <button className="btn">Connect</button>
          </form>
          <p role="status">{msg}</p>
        </li>
        {ios && (
          <li>
            <h2>Play in Safari</h2>
            <p>Open the games from the Play tab in Safari. Scores aren&apos;t seen from the NYT Games app or a Home Screen web app. Leave each game on its final screen
              until the green <b>Daily Games: saved</b> message appears; TimeGuessr, Metazooa and Thrice can only be read from that screen.</p>
          </li>
        )}
      </ol>
    </>
  );
}
