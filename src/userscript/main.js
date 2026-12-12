(function () {
  "use strict";
  const SITE = "__ORIGIN__";
  const VERSION = "__VERSION__";
  const host = location.hostname.replace(/^www\./, "");

  // On the Daily Games site itself: save the key the setup page hands over.
  if (location.origin === SITE) {
    document.documentElement.dataset.dgScript = VERSION;
    window.addEventListener("dg:key", async (e) => {
      const { key, device } = JSON.parse(e.detail);
      await GM.setValue("key", key);
      await GM.setValue("device", device);
      await GM.setValue("sent", "[]"); // resend everything; the server ignores repeats
      window.dispatchEvent(new CustomEvent("dg:saved"));
    });
    window.dispatchEvent(new CustomEvent("dg:ready"));
    return;
  }

  const game =
    host === "krillion.io" ? "krillion"
    : host === "chainle.io" ? "chainle"
    : host === "minutecryptic.com" ? "minutecryptic"
    : host === "timeguessr.com" ? "timeguessr"
    : host === "metazooa.com" ? "metazooa"
    : host === "thrice.geekswhodrink.com" ? "thrice"
    : host === "raddle.quest" ? "raddle"
    : host === "nytimes.com" && location.pathname.startsWith("/games/wordle") ? "wordle"
    : host === "nytimes.com" && location.pathname.startsWith("/games/connections") ? "connections"
    : null;
  if (!game || window.top !== window.self) return;

  const read = makeReaders(window.localStorage, window.sessionStorage, document)[game];

  function toast(text, bad) {
    const el = document.createElement("div");
    el.textContent = text;
    el.dataset.dgToast = "";
    el.style.cssText = "position:fixed;z-index:2147483647;left:50%;bottom:calc(24px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);max-width:calc(100vw - 32px);padding:10px 18px;border-radius:999px;text-align:center;" +
      "font:600 14px/1.3 system-ui,sans-serif;color:#fff;box-shadow:0 4px 18px rgba(0,0,0,.35);background:" + (bad ? "#a83232" : "#1f6f4a");
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }

  function post(key, body) {
    return new Promise((resolve) => {
      GM.xmlHttpRequest({
        method: "POST", url: SITE + "/api/results", data: JSON.stringify(body), timeout: 15000,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        onload: (r) => resolve(r.status), onerror: () => resolve(0), ontimeout: () => resolve(0),
      });
    });
  }

  let busy = false, waitUntil = 0, warned = false;
  async function check() {
    if (busy || Date.now() < waitUntil) return;
    busy = true;
    try {
      const found = read();
      if (!found.length) return;
      const sent = new Set(JSON.parse(await GM.getValue("sent", "[]")));
      // A percentile that appears or changes later is sent as an update.
      const id = (r) => r.game + "|" + r.puzzleDate + (r.percentile == null ? "" : "|" + r.percentile);
      const label = (r) => r.summary + (r.percentile == null ? "" : " · better than " + r.percentile + "%");
      const fresh = found.filter((r) => !sent.has(id(r))).slice(0, 50);
      if (!fresh.length) return;
      const key = await GM.getValue("key", "");
      const warn = (t) => { if (!warned) toast(t, true); warned = true; waitUntil = Date.now() + 60000; };
      if (!key) return warn("Daily Games: open " + SITE + "/setup to connect this browser");
      const status = await post(key, { device: await GM.getValue("device", ""), results: fresh });
      if (status === 200) {
        // Re-read so a save from another game's tab isn't lost.
        const now = JSON.parse(await GM.getValue("sent", "[]"));
        await GM.setValue("sent", JSON.stringify([...new Set([...now, ...fresh.map(id)])].slice(-3000)));
        warned = false;
        toast("Daily Games: saved " + (fresh.length === 1 ? label(fresh[0]) : fresh.length + " results") + " ✓");
      } else warn(status === 401 ? "Daily Games: wrong key, reconnect at " + SITE + "/setup" : "Daily Games: couldn't save, will retry");
    } catch (e) {
      console.warn("[Daily Games]", e);
    } finally {
      busy = false;
    }
  }
  check();
  setInterval(check, 2000);
  // iOS Safari pauses timers in background tabs: also try when the tab is shown, hidden or left.
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", check);
  window.addEventListener("pagehide", check);
})();
