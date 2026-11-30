"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FLAGS, POOLS, QUIZ_SIZE, checkAnswer, choicesFor, findFlag, flagByCode, hintWords, letterCount, lookalikes, poolCodes, shuffle, tipFor, withAnswers, type Stats } from "@/lib/flags.mjs";

type Mode = "choice" | "type";
type Attempt = { id: string; flag: string; correct: boolean; mode: Mode; hints: number; answer: string | null; at: number };
type Question = { code: string; choices: string[] };
// `qs` grows past `size` as missed flags come back for unscored practice.
type Quiz = { qs: Question[]; size: number; mode: Mode; i: number; done: Attempt[] };

// Answers wait here until the server has them, so a dropped connection loses nothing.
const QUEUE = "dg-flag-queue";
let memory: Attempt[] = [];
const readQueue = (): Attempt[] => { try { return JSON.parse(localStorage.getItem(QUEUE) ?? "[]"); } catch { return memory; } };
const writeQueue = (q: Attempt[]) => { memory = q; try { localStorage.setItem(QUEUE, JSON.stringify(q)); } catch { /* kept in memory */ } };

const hintsText = (n: number) => `${n} ${n === 1 ? "hint" : "hints"}`;
const nameOf = (code: string) => flagByCode.get(code)!.name;

const wiki = (name: string) => `https://en.wikipedia.org/wiki/Special:Search?go=Go&search=${encodeURIComponent("Flag of " + name)}`;

// crypto.randomUUID is missing on plain http, as when testing from a phone.
const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
};

function FlagImg({ code, named }: { code: string; named?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/flags/${code}.svg`} alt={named ? `Flag of ${nameOf(code)}` : "Flag to name"} loading={named ? "lazy" : "eager"} />;
}

export default function FlagQuiz({ initial, connected }: { initial: Stats; connected: boolean }) {
  const [stats, setStats] = useState(initial);
  const [auth, setAuth] = useState(connected);
  const [unsaved, setUnsaved] = useState(0);
  const [mode, setMode] = useState<Mode>("choice");
  const [pool, setPool] = useState("all");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const sending = useRef(false);

  const flush = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      for (let batch = readQueue().slice(0, 100); batch.length; batch = readQueue().slice(0, 100)) {
        const r = await fetch("/api/flags", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attempts: batch }) });
        if (r.status === 401) setAuth(false);
        if (!r.ok) break;
        const ids = new Set(batch.map((a) => a.id));
        writeQueue(readQueue().filter((a) => !ids.has(a.id)));
      }
    } catch { /* offline: retried later */ } finally {
      sending.current = false;
      setUnsaved(readQueue().length);
    }
  }, []);

  // Answers left over from an earlier visit aren't in the server's numbers yet.
  useEffect(() => {
    const start = setTimeout(() => { setStats((s) => withAnswers(s, readQueue())); flush(); }, 0);
    const t = setInterval(() => { if (readQueue().length) flush(); }, 20000);
    window.addEventListener("online", flush);
    return () => { clearTimeout(start); clearInterval(t); window.removeEventListener("online", flush); };
  }, [flush]);

  function start(codes: string[]) {
    const qs = shuffle(codes).slice(0, QUIZ_SIZE).map((code) => ({ code, choices: choicesFor(code) }));
    if (qs.length) { setQuiz({ qs, size: qs.length, mode, i: 0, done: [] }); window.scrollTo(0, 0); }
  }

  function record(a: Attempt) {
    // A missed flag comes back at the end, until it's answered correctly.
    if (quiz && !a.correct) setQuiz((q) => q && { ...q, qs: [...q.qs, { code: a.flag, choices: choicesFor(a.flag) }] });
    if (quiz && quiz.i >= quiz.size) return;
    writeQueue([...readQueue(), a]);
    setUnsaved(readQueue().length);
    setStats((s) => withAnswers(s, [a]));
    setQuiz((q) => q && { ...q, done: [...q.done, a] });
    if (auth) flush();
  }

  const connect = !auth && <Connect onDone={() => { setAuth(true); flush(); }} />;
  const pending = auth && unsaved > 0 && <p className="note" role="status">{unsaved} {unsaved === 1 ? "answer" : "answers"} waiting to save</p>;

  if (quiz && quiz.i < quiz.qs.length) {
    const q = quiz.qs[quiz.i];
    const practice = quiz.i >= quiz.size;
    const left = quiz.qs.length - quiz.i;
    return (
      <>
        <div className="qbar">
          {practice
            ? <span><b>Practice</b> (not scored), {left} to go</span>
            : <><span>{quiz.i + 1} of {quiz.size}</span><span>{quiz.done.filter((a) => a.correct).length} right</span></>}
          <button type="button" className="link" onClick={() => setQuiz(practice ? { ...quiz, i: quiz.qs.length } : null)}>{practice ? "Skip to results" : "End quiz"}</button>
        </div>
        <progress value={quiz.done.length} max={quiz.size} aria-label="Quiz progress" />
        <Ask key={quiz.i} q={q} mode={quiz.mode} nextLabel={quiz.i === quiz.qs.length - 1 ? "See results" : quiz.i === quiz.size - 1 ? "Practice the ones you missed" : "Next flag"} onAnswer={record}
          onNext={() => { setQuiz({ ...quiz, i: quiz.i + 1 }); window.scrollTo(0, 0); }} />
        {quiz.qs[quiz.i + 1] && <link rel="prefetch" as="image" href={`/flags/${quiz.qs[quiz.i + 1].code}.svg`} />}
        {connect}{pending}
      </>
    );
  }

  if (quiz) {
    const right = quiz.done.filter((a) => a.correct).length;
    const hinted = quiz.done.filter((a) => a.correct && a.hints).length;
    return (
      <>
        <h2 className="big">{right} of {quiz.done.length} right{hinted > 0 && `, ${hinted} with hints`}</h2>
        <div className="row">
          <button type="button" className="btn" onClick={() => setQuiz(null)}>New quiz</button>
        </div>
        {connect}{pending}
        <ul className="flaglist">
          {quiz.done.map((a) => (
            <li key={a.id}>
              <FlagImg code={a.flag} named />
              <span><b>{nameOf(a.flag)}</b><small>{a.correct ? "Right" : a.answer ? `You said ${a.answer}` : "Not answered"}{a.hints > 0 && ` with ${hintsText(a.hints)}`}</small></span>
              <Marks recent={[a.correct]} hints={[a.hints]} />
            </li>
          ))}
        </ul>
      </>
    );
  }

  const size = poolCodes(pool, stats).length;
  return (
    <>
      <section className="panel">
        <h2>Answer by</h2>
        <div className="chips">
          {([["choice", "Multiple choice"], ["type", "Typing the name"]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>
          ))}
        </div>
        <h2>Flags from</h2>
        <div className="chips">
          {POOLS.map((p) => (
            <button key={p.id} type="button" aria-pressed={pool === p.id} onClick={() => setPool(p.id)}>{p.name} <span className="count">{poolCodes(p.id, stats).length}</span></button>
          ))}
        </div>
        <button type="button" className="btn" disabled={!size} onClick={() => start(poolCodes(pool, stats))}>
          {size ? `Start quiz: ${Math.min(size, QUIZ_SIZE)} ${size === 1 ? "flag" : "flags"}` : "No flags here"}
        </button>
      </section>
      {connect}{pending}
      <Progress stats={stats} />
    </>
  );
}

function Ask({ q, mode, nextLabel, onAnswer, onNext }: { q: Question; mode: Mode; nextLabel: string; onAnswer: (a: Attempt) => void; onNext: () => void }) {
  const name = nameOf(q.code);
  const [text, setText] = useState("");
  const [hints, setHints] = useState(0);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ correct: boolean; picked: string | null; typo?: boolean; allShown?: boolean } | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const answered = useRef(false);
  const total = letterCount(name);

  const finish = useCallback((correct: boolean, picked: string | null, extra: { typo?: boolean; allShown?: boolean } = {}, used = hints) => {
    if (answered.current) return;
    answered.current = true;
    setResult({ correct, picked, ...extra });
    onAnswer({ id: newId(), flag: q.code, correct, mode, hints: used, answer: picked?.slice(0, 60) ?? null, at: Date.now() });
  }, [hints, mode, onAnswer, q.code]);

  useEffect(() => { if (result) next.current?.focus(); }, [result]);
  useEffect(() => {
    if (mode !== "choice") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).tagName === "INPUT") return;
      const c = q.choices[Number(e.key) - 1];
      if (c) finish(c === q.code, nameOf(c));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, q, finish]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const verdict = checkAnswer(q.code, text);
    if (verdict === "twin") return setNote("Another country has a nearly identical flag, and that's the one you named. Try again; this try doesn't count.");
    finish(verdict !== "wrong", text.trim(), { typo: verdict === "typo" });
  }

  function hint() {
    const n = hints + 1;
    setHints(n);
    if (n >= total) finish(false, null, { allShown: true }, n);
    else input.current?.focus();
  }

  return (
    <section className="ask">
      <div className="bigflag"><FlagImg code={q.code} named={!!result} /></div>
      {mode === "choice" ? (
        <div className="choices">
          {q.choices.map((c, i) => (
            <button key={c} type="button" disabled={!!result} onClick={() => finish(c === q.code, nameOf(c))}
              className={!result ? "" : c === q.code ? "good" : nameOf(c) === result.picked ? "bad" : "dim"}>
              <kbd aria-hidden>{i + 1}</kbd>{nameOf(c)}
            </button>
          ))}
        </div>
      ) : !result && (
        <form onSubmit={submit}>
          {hints > 0 && (
            <p className="letters" aria-label={`Letters so far: ${[...name].filter((c) => /\p{L}/u.test(c)).slice(0, hints).join(" ")}`}>
              {hintWords(name, hints).map((w, i) => <span key={i}>{w.map((c, j) => <i key={j}>{c ?? "_"}</i>)}</span>)}
            </p>
          )}
          <input ref={input} value={text} onChange={(e) => { setText(e.target.value); setNote(""); }} autoFocus placeholder="Country" aria-label="Country name"
            maxLength={60} autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} />
          <p className="note" role="status">{note}</p>
          <div className="row">
            <button className="btn" disabled={!text.trim()}>Check</button>
            <button type="button" className="btn alt" onClick={hint}>{hints ? "Next letter" : "Give me a letter"}</button>
          </div>
        </form>
      )}
      {!result && <button type="button" className="link" onClick={() => finish(false, null)}>I don&apos;t know</button>}
      {result && (
        <div className="verdict">
          <p role="status"><b className={result.correct ? "ok" : "no"}>{result.correct ? "Right" : "Wrong"}</b>{" "}
            {result.correct && !result.typo ? name : `Answer: ${name}.`}
            {result.correct && hints > 0 && ` with ${hintsText(hints)}.`}
            {result.typo && ` You typed ${result.picked}, close enough.`}
            {!result.correct && mode === "type" && result.picked && !findFlag(result.picked) && ` You typed ${result.picked}.`}
            {result.allShown && " Every letter was shown, so it counts as wrong."}</p>
          {!result.correct && <Learn code={q.code} picked={result.picked ? findFlag(result.picked) : undefined} />}
          <button ref={next} type="button" className="btn" onClick={onNext}>{nextLabel}</button>
        </div>
      )}
    </section>
  );
}

// Shown after a miss: the two flags side by side, then anything else it's easily taken for.
function Learn({ code, picked }: { code: string; picked?: string }) {
  const f = flagByCode.get(code)!;
  const others = lookalikes(code).filter((l) => l.code !== picked);
  const tip = picked && tipFor(code, picked);
  return (
    <div className="learn">
      {picked && (
        <>
          <div className="pair">
            <figure><FlagImg code={code} named /><figcaption><b>{f.name}</b><small>this flag</small></figcaption></figure>
            <figure><FlagImg code={picked} named /><figcaption><b>{nameOf(picked)}</b><small>your answer</small></figcaption></figure>
          </div>
          {tip && <p><b>Tell them apart:</b> {tip}</p>}
        </>
      )}
      {others.length > 0 && (
        <>
          <p>{picked ? "Also easy to confuse with:" : "Easy to confuse with:"}</p>
          <ul>{others.map((l) => <li key={l.code}><FlagImg code={l.code} named /><span><b>{nameOf(l.code)}</b><small>{l.tip}</small></span></li>)}</ul>
        </>
      )}
      <p>Where: {f.area}. <a href={wiki(f.name)} target="_blank" rel="noopener">What the flag means</a></p>
      <p className="note">You&apos;ll get this one again at the end.</p>
    </div>
  );
}

function Connect({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState("");
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Checking…");
    const r = await fetch("/api/connect", { method: "POST", headers: { Authorization: `Bearer ${key.trim()}` } }).catch(() => null);
    if (r?.ok) onDone(); else setMsg(r?.status === 401 ? "That key isn't right." : "Couldn't reach the site. Try again.");
  }
  return (
    <form className="connect" onSubmit={go}>
      <label htmlFor="dg-key">Enter your key once to save answers from this browser.</label>
      <div className="row"><input id="dg-key" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" required /><button className="btn">Connect</button></div>
      <p className="note" role="status">{msg}</p>
    </form>
  );
}

// A small number beside a mark is how many hints were used.
function Marks({ recent, hints }: { recent: boolean[]; hints: number[] }) {
  return <span className="marks">{recent.map((c, i) => <span key={i} className={c ? "ok" : "no"}><span aria-hidden>{c ? "✓" : "✗"}</span><span className="sr">{c ? "right " : "wrong "}</span>{hints[i] > 0 && <sup><span className="sr">with </span>{hints[i]}<span className="sr"> {hints[i] === 1 ? "hint" : "hints"} </span></sup>}</span>)}</span>;
}

const SORTS = [["worst", "Weakest first"], ["name", "A to Z"]] as const;

function Progress({ stats }: { stats: Stats }) {
  const [sort, setSort] = useState<"worst" | "name">("worst");
  const seen = useMemo(() => {
    const list = FLAGS.flatMap((f) => { const s = stats[f.code]; return s ? [{ ...f, s }] : []; });
    return sort === "name" ? list : list.sort((a, b) => a.s.correct / a.s.total - b.s.correct / b.s.total || b.s.total - a.s.total);
  }, [stats, sort]);
  const total = seen.reduce((n, f) => n + f.s.total, 0), right = seen.reduce((n, f) => n + f.s.correct, 0);
  return (
    <section className="progress">
      <h2 className="big">Your flags</h2>
      {!total ? <p className="lede">Flags you&apos;ve answered will be listed here.</p> : (
        <>
          <p className="lede">{seen.length} of {FLAGS.length} tried, {Math.round((100 * right) / total)}% right overall. Marks show the last three tries, newest on the right. A small number is how many hints you used.</p>
          <div className="chips">{SORTS.map(([id, label]) => <button key={id} type="button" aria-pressed={sort === id} onClick={() => setSort(id)}>{label}</button>)}</div>
          <ul className="flaglist">
            {seen.map((f) => (
              <li key={f.code}>
                <FlagImg code={f.code} named />
                <span><b>{f.name}</b><small>{f.s.correct} of {f.s.total} right{f.s.hinted > 0 && `, ${f.s.hinted} with hints`}</small></span>
                <Marks recent={[...f.s.recent].reverse()} hints={[...f.s.recentHints].reverse()} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
