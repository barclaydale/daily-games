"use client";
import { useEffect, useState } from "react";

export default function SetupForm() {
  const [script, setScript] = useState(false);
  const [key, setKey] = useState("");
  const [device, setDevice] = useState("Laptop");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const look = () => setScript(!!document.documentElement.dataset.dgScript);
    const t = setInterval(look, 500);
    const saved = () => setMsg("Connected. Finish a game and its score will appear here.");
    window.addEventListener("dg:saved", saved);
    return () => { clearInterval(t); window.removeEventListener("dg:saved", saved); };
  }, []);

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Checking…");
    const r = await fetch("/api/connect", { method: "POST", headers: { Authorization: `Bearer ${key.trim()}` } }).catch(() => null);
    if (!r?.ok) return setMsg(r?.status === 401 ? "That key isn't right." : "Couldn't reach the site. Try again.");
    // A string detail crosses the userscript sandbox safely; objects may not.
    window.dispatchEvent(new CustomEvent("dg:key", { detail: JSON.stringify({ key: key.trim(), device: device.trim() }) }));
  }

  return (
    <ol className="steps">
      <li>
        <h2>Install Tampermonkey</h2>
        <p>Get it from <a href="https://www.tampermonkey.net/" target="_blank" rel="noopener">tampermonkey.net</a>. In Chrome, open its extension details and turn on <b>Allow User Scripts</b>.</p>
      </li>
      <li>
        <h2>Install the script {script && <span className="ok">Installed ✓</span>}</h2>
        <p><a className="btn" href="/daily-games.user.js">Install script</a></p>
        {!script && <p>Reload this page after installing.</p>}
      </li>
      <li>
        <h2>Connect this browser</h2>
        <form onSubmit={connect}>
          <label>Key <input type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" required /></label>
          <label>Device name <input value={device} onChange={(e) => setDevice(e.target.value)} maxLength={40} /></label>
          <button className="btn" disabled={!script}>Connect</button>
        </form>
        <p role="status">{msg}</p>
      </li>
    </ol>
  );
}
