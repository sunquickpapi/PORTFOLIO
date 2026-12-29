"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Courier_Prime, JetBrains_Mono } from "next/font/google";
import { ArrowLeft, ArrowUpRight, Check, Copy, Search, X } from "lucide-react";
import { highlight } from "@/lib/highlight";
import PixelField from "@/components/Home/PixelField";

const courier = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "600"], display: "swap" });

/* ───────────── data: notes, code snippets and GitHub gists become one dated log ───────────── */

export type Kind = "note" | "code" | "gist";

export interface Entry {
    key: string;
    kind: Kind;
    title: string;
    date: string;
    text: string; // plain text; ``` fences inside it become code blocks
    code?: string; // code snippets and gists
    lang?: string;
    label?: string; // note type / snippet category / gist file name
    tags: string[];
    url?: string; // gists: the page on GitHub
    color?: string; // notes: the sticky-note colour
    pinned?: boolean;
}

type NoteRow = { id: string; title: string; content: string; type: string; color: string; pinned: boolean; created_at: string };
type SnippetRow = { id: string; title: string; description: string; code: string; language: string; category: string; tags: string; created_at: string };
type GistRow = { id: string; title: string; filename: string; language: string; files: number; code: string; url: string; created_at: string };

const getJson = (u: string) =>
    fetch(u)
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => (Array.isArray(d) ? d : []))
        .catch(() => []);

async function loadEntries(): Promise<Entry[]> {
    const [notes, snippets, gists] = (await Promise.all([getJson("/api/notes"), getJson("/api/snippets"), getJson("/api/gists")])) as [
        NoteRow[],
        SnippetRow[],
        GistRow[],
    ];
    const all: Entry[] = [
        ...notes.map((n) => ({
            key: `note-${n.id}`,
            kind: "note" as const,
            title: (n.title || "").trim(),
            date: n.created_at,
            text: n.content || "",
            label: n.type || "note",
            tags: [],
            color: n.color || "#3A99C9",
            pinned: n.pinned,
        })),
        ...snippets.map((s) => ({
            key: `code-${s.id}`,
            kind: "code" as const,
            title: (s.title || "").trim(),
            date: s.created_at,
            text: s.description || "",
            code: s.code || "",
            lang: s.language || "",
            label: s.category || "",
            tags: (s.tags || "")
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean),
        })),
        ...gists.map((g) => ({
            key: `gist-${g.id}`,
            kind: "gist" as const,
            title: g.title,
            date: g.created_at,
            text: "",
            code: g.code,
            lang: g.language || "",
            label: g.files > 1 ? `${g.filename} · ${g.files} files` : g.filename,
            tags: [],
            url: g.url,
        })),
    ];
    return all.sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

/* ───────────── helpers ───────────── */

const pad2 = (n: number) => String(n).padStart(2, "0");
const dayMonth = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit" }).toUpperCase();
const fullDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }).toUpperCase();
const monthKey = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();

const CLOSED_K = 0.84; // the shut notebook is drawn a bit smaller
const INTRO_MS = 2300; // the whole opening, start to finish

const KIND_LABEL: Record<Kind, string> = { note: "NOTE", code: "CODE", gist: "GIST" };
const FILTERS: { id: "all" | Kind; label: string }[] = [
    { id: "all", label: "All" },
    { id: "note", label: "Notes" },
    { id: "code", label: "Code" },
    { id: "gist", label: "Gists" },
];

function useCopy() {
    const [done, setDone] = useState(false);
    const timer = useRef<number | undefined>(undefined);
    const copy = useCallback((text: string) => {
        navigator.clipboard?.writeText(text).then(() => {
            setDone(true);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setDone(false), 1800);
        });
    }, []);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    return { done, copy };
}

/** A dark code card with its own Copy button. */
function CodeBlock({ code, label }: { code: string; label?: string }) {
    const { done, copy } = useCopy();
    const html = useMemo(() => highlight(code.replace(/\s+$/, "")), [code]);
    return (
        <div className="snb-code">
            <div className="snb-code-bar">
                <span className={`dl-code-label ${courier.className}`}>{(label || "CODE").toUpperCase()}</span>
                <button type="button" className={`snb-copy ${done ? "is-done" : ""}`} onClick={() => copy(code)}>
                    {done ? <Check size={13} strokeWidth={2.6} /> : <Copy size={13} strokeWidth={2.4} />}
                    {done ? "Copied" : "Copy"}
                </button>
            </div>
            <pre className={mono.className}>
                <code dangerouslySetInnerHTML={{ __html: html }} />
            </pre>
        </div>
    );
}

/** `inline code` inside a line of text. */
function Inline({ text }: { text: string }) {
    const parts = text.split(/(`[^`\n]+`)/g);
    return (
        <>
            {parts.map((p, i) =>
                p.startsWith("`") && p.endsWith("`") && p.length > 2 ? (
                    <code key={i} className={`dl-inline ${mono.className}`}>
                        {p.slice(1, -1)}
                    </code>
                ) : (
                    <Fragment key={i}>{p.replace(/\*\*(.+?)\*\*/g, "$1")}</Fragment>
                ),
            )}
        </>
    );
}

/** Plain text with light markdown: headings, lists, `inline code` and ``` fenced code blocks. */
function Body({ text }: { text: string }) {
    const blocks = useMemo(() => {
        const out: ({ t: "text"; v: string } | { t: "code"; v: string; lang: string })[] = [];
        const re = /```([\w+#.-]*)[^\n]*\n([\s\S]*?)(?:```|$)/g;
        let last = 0;
        for (const m of text.matchAll(re)) {
            const at = m.index ?? 0;
            if (at > last) out.push({ t: "text", v: text.slice(last, at) });
            out.push({ t: "code", v: m[2], lang: m[1] });
            last = at + m[0].length;
        }
        if (last < text.length) out.push({ t: "text", v: text.slice(last) });
        return out;
    }, [text]);
    return (
        <>
            {blocks.map((b, i) =>
                b.t === "code" ? (
                    <CodeBlock key={i} code={b.v} label={b.lang} />
                ) : (
                    <div key={i} className="dl-text">
                        {b.v
                            .replace(/^\n+|\n+$/g, "")
                            .split("\n")
                            .map((line, j) => {
                                const h = line.match(/^#{1,6}\s+(.*)/);
                                if (h)
                                    return (
                                        <p key={j} className="dl-h">
                                            <Inline text={h[1]} />
                                        </p>
                                    );
                                if (!line.trim() || /^\s*([-*_])\1{2,}\s*$/.test(line)) return <p key={j} className="dl-gap" />;
                                const li = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
                                return (
                                    <p key={j} className={li ? "dl-li" : undefined}>
                                        <Inline text={li ? line.trim() : line} />
                                    </p>
                                );
                            })}
                    </div>
                ),
            )}
        </>
    );
}

/* ───────────── left page: the log (+ dev notes) ───────────── */

function LogPage({
    list,
    counts,
    filter,
    setFilter,
    activeKey,
    onPick,
    notes,
    home,
}: {
    list: Entry[];
    counts: Record<"all" | Kind, number>;
    filter: "all" | Kind;
    setFilter?: (f: "all" | Kind) => void;
    activeKey?: string;
    onPick: (e: Entry) => void;
    notes: Entry[];
    home?: boolean;
}) {
    return (
        <div className="snb-sheet snb-left">
            <span className="snb-holes" aria-hidden="true" />
            <div className="snb-body">
                <header className="snb-index-head">
                    <span className={`snb-kicker ${courier.className}`}>{home ? "FILE:: N°04 · DEV LOG" : "DEV LOG · VOL. 01"}</span>
                    <h2 className="snb-index-title">{home ? "Dev Log" : "Log"}</h2>
                </header>

                {!home && setFilter && (
                    <div className={`dl-filters ${courier.className}`} role="tablist" aria-label="Show">
                        {FILTERS.filter((f) => f.id !== "gist" || counts.gist > 0).map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                role="tab"
                                aria-selected={filter === f.id}
                                className={filter === f.id ? "is-on" : ""}
                                onClick={() => setFilter(f.id)}
                            >
                                {f.label.toUpperCase()} <span>{pad2(counts[f.id])}</span>
                            </button>
                        ))}
                    </div>
                )}

                <ol className="snb-index">
                    {list.map((e, i) => {
                        const m = monthKey(e.date);
                        const showMonth = !home && (i === 0 || m !== monthKey(list[i - 1].date));
                        return (
                            <Fragment key={e.key}>
                                {showMonth && <li className={`dl-month ${courier.className}`}>{m}</li>}
                                <li>
                                    <button
                                        type="button"
                                        className={`snb-entry ${e.key === activeKey ? "is-on" : ""}`}
                                        onClick={() => onPick(e)}
                                        aria-current={e.key === activeKey}
                                    >
                                        <span className={`dl-date ${courier.className}`}>{dayMonth(e.date)}</span>
                                        <span className="snb-entry-title">{e.title}</span>
                                        <span className="snb-entry-dots" aria-hidden="true" />
                                        <span className={`dl-stamp is-${e.kind} ${courier.className}`}>{KIND_LABEL[e.kind]}</span>
                                    </button>
                                </li>
                            </Fragment>
                        );
                    })}
                    {list.length === 0 && <li className={`snb-index-empty ${courier.className}`}>NOTHING MATCHES. TRY ANOTHER WORD.</li>}
                </ol>

                {notes.length > 0 && (
                    <div className="snb-notes" role="region" aria-label="Dev notes">
                        <span className={`snb-kicker ${courier.className}`}>DEV NOTES · {pad2(notes.length)}</span>
                        <div className="snb-postits">
                            {notes.slice(0, 3).map((n, i) => (
                                <button
                                    type="button"
                                    key={n.key}
                                    className={`snb-postit ${n.key === activeKey ? "is-on" : ""}`}
                                    style={{ ["--pc" as string]: n.color || "#3A99C9", ["--rot" as string]: `${[-3, 2, -1.5][i % 3]}deg` }}
                                    onClick={() => onPick(n)}
                                >
                                    <span className="snb-tape" aria-hidden="true" />
                                    <span className={`snb-postit-type ${courier.className}`}>{(n.label || "note").toUpperCase()}</span>
                                    <span className="snb-postit-title">{n.title}</span>
                                    <span className={`snb-postit-date ${courier.className}`}>{dayMonth(n.date)}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

/* ───────────── right page: the open entry ───────────── */

function EntryPage({ entry, no }: { entry?: Entry; no: number }) {
    const { done, copy } = useCopy();
    return (
        <div className="snb-sheet snb-right">
            <span className="snb-holes" aria-hidden="true" />
            {entry ? (
                <div className="snb-body dl-open" key={entry.key}>
                    <div className={`snb-entry-meta ${courier.className}`}>
                        <span>ENTRY No. {pad2(no)}</span>
                        <span>{fullDate(entry.date)}</span>
                    </div>
                    <h3 className="snb-title">{entry.title}</h3>
                    <div className="snb-badges">
                        <span className={`dl-stamp is-${entry.kind} is-big ${courier.className}`}>{KIND_LABEL[entry.kind]}</span>
                        {entry.lang && <span className="snb-lang">{entry.lang}</span>}
                        {entry.label && entry.kind !== "gist" && <span className="snb-cat">{entry.label}</span>}
                        {entry.tags.slice(0, 3).map((t) => (
                            <span key={t} className="snb-tag">
                                #{t}
                            </span>
                        ))}
                    </div>

                    <div className="dl-read">
                        {entry.text && <Body text={entry.text} />}
                        {entry.code && <CodeBlock code={entry.code} label={entry.kind === "gist" ? entry.label || entry.lang : entry.lang} />}
                        {!entry.text && !entry.code && <p className={`snb-index-empty ${courier.className}`}>THIS PAGE IS STILL BLANK.</p>}
                    </div>

                    {(entry.url || entry.kind === "note") && (
                        <div className="dl-actions">
                            {entry.kind === "note" && (
                                <button type="button" className={`dl-btn ${done ? "is-done" : ""}`} onClick={() => copy(entry.text || entry.title)}>
                                    {done ? <Check size={14} strokeWidth={2.6} /> : <Copy size={14} strokeWidth={2.4} />}
                                    {done ? "Copied" : "Copy note"}
                                </button>
                            )}
                            {entry.url && (
                                <a className="dl-btn" href={entry.url} target="_blank" rel="noreferrer">
                                    Open on GitHub <ArrowUpRight size={14} strokeWidth={2.4} />
                                </a>
                            )}
                        </div>
                    )}
                </div>
            ) : (
                <div className="snb-body snb-blank" />
            )}
        </div>
    );
}

/* ───────────── the notebook ───────────── */

/**
 * The Dev Log: one open spiral notebook. The left page lists notes, code snippets and GitHub
 * gists together by date (with the dev notes as sticky notes underneath); the right page is the
 * entry you picked, with any code ready to copy. `home` is the smaller homepage version.
 */
export default function DevNotebook({ home = false }: { home?: boolean }) {
    const BW = home ? 1080 : 1180;
    const BH = home ? 580 : 700;
    const [entries, setEntries] = useState<Entry[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<"all" | Kind>("all");
    const [activeKey, setActiveKey] = useState<string>();
    const [scale, setScale] = useState(1);
    const [stack, setStack] = useState(false);
    // homepage only: the notebook arrives shut and its cover swings open once, when the section comes into view
    const [intro, setIntro] = useState<"closed" | "opening" | "open">(home ? "closed" : "open");
    const fitRef = useRef<HTMLDivElement>(null);
    const entryRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let live = true;
        loadEntries()
            .then((all) => {
                if (!live) return;
                setEntries(all);
                // open the newest code entry first (it has something to copy), else the newest entry
                const first = all.find((e) => e.kind !== "note") || all[0];
                if (first) setActiveKey(first.key);
            })
            .finally(() => live && setLoading(false));
        return () => {
            live = false;
        };
    }, []);

    // fit the notebook to the space; narrow screens stack the two pages instead
    useEffect(() => {
        const fit = () => {
            const narrow = window.innerWidth < 900;
            setStack(narrow);
            if (narrow) return;
            const w = (fitRef.current?.clientWidth || window.innerWidth) - 24;
            const room = home ? window.innerHeight - 124 - 40 - 130 : window.innerHeight - 130;
            setScale(Math.max(0.55, Math.min(1, w / (BW + 24), room / (BH + 24))));
        };
        fit();
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, [loading, home, BW, BH]);

    useEffect(() => {
        if (!home || loading || intro !== "closed") return;
        const el = fitRef.current;
        if (!el) return;
        if (stack || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setIntro("open");
            return;
        }
        const io = new IntersectionObserver(
            ([en]) => {
                if (!en.isIntersecting) return;
                io.disconnect();
                setIntro("opening");
            },
            { threshold: 0.45 },
        );
        io.observe(el);
        return () => io.disconnect();
    }, [home, loading, stack, intro]);

    // once the cover has landed, the plain open notebook takes over
    useEffect(() => {
        if (intro !== "opening") return;
        const id = window.setTimeout(() => setIntro("open"), INTRO_MS + 500);
        return () => window.clearTimeout(id);
    }, [intro]);

    const counts = useMemo(() => {
        const c = { all: entries.length, note: 0, code: 0, gist: 0 };
        entries.forEach((e) => c[e.kind]++);
        return c;
    }, [entries]);

    const shown = useMemo(() => {
        if (home) return entries.slice(0, 5);
        const q = search.trim().toLowerCase();
        return entries.filter(
            (e) =>
                (filter === "all" || e.kind === filter) &&
                (!q || [e.title, e.text, e.lang, e.label, ...e.tags].some((v) => (v || "").toLowerCase().includes(q))),
        );
    }, [entries, filter, search, home]);

    const notes = useMemo(() => entries.filter((e) => e.kind === "note").sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned)), [entries]);
    const active = entries.find((e) => e.key === activeKey);
    // entries are numbered oldest first, like a real log
    const activeNo = active ? entries.length - entries.indexOf(active) : 0;

    const pick = useCallback(
        (e: Entry) => {
            setActiveKey(e.key);
            if (stack) entryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        },
        [stack],
    );

    // keep the open entry inside the filtered list (full page only)
    useEffect(() => {
        if (home || !shown.length || shown.some((e) => e.key === activeKey)) return;
        // a sticky note may be open while the list shows another kind: leave it open
        if (active?.kind === "note" && filter !== "note" && !search) return;
        setActiveKey(shown[0].key);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [shown]);

    // ↑ / ↓ (or ← / →) walk through the log
    useEffect(() => {
        if (home) return;
        const key = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement)?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA") return;
            const i = shown.findIndex((s) => s.key === activeKey);
            if (!shown.length) return;
            if (e.key === "ArrowDown" || e.key === "ArrowRight") {
                e.preventDefault();
                pick(shown[(i + 1) % shown.length]);
            } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
                e.preventDefault();
                pick(shown[(i - 1 + shown.length) % shown.length]);
            }
        };
        window.addEventListener("keydown", key);
        return () => window.removeEventListener("keydown", key);
    }, [shown, activeKey, pick, home]);

    const book = (
        <div ref={fitRef} className={`snb-main ${home ? "is-home" : ""}`}>
            {loading ? (
                <p className={`snb-loading ${courier.className}`}>OPENING THE NOTEBOOK…</p>
            ) : (
                <div
                    className={`snb-fit ${stack ? "is-stack" : ""} ${!stack && intro !== "open" ? `dl-intro is-${intro}` : ""}`}
                    style={
                        stack
                            ? undefined
                            : {
                                  height: (BH + 24) * scale,
                                  width: (BW + 24) * scale,
                                  ["--bw" as string]: `${BW}px`,
                                  ["--bh" as string]: `${BH}px`,
                                  // shut, only the right half (the front cover) is there: drawn smaller and
                                  // centred, then it grows and the spread eases into place as it opens
                                  ["--cx" as string]: `${Math.round(BW * scale * (0.5 - 0.75 * CLOSED_K))}px`,
                                  ["--cy" as string]: `${Math.round(((1 - CLOSED_K) * BH * scale) / 2)}px`,
                                  ["--mx" as string]: `${Math.round(-0.25 * BW * scale)}px`,
                              }
                    }
                >
                    <div className="snb-book" data-no-ripple style={stack ? undefined : { transform: `scale(${scale})` }}>
                        {!stack && <div className="snb-cover" aria-hidden="true" />}
                        {!stack && intro !== "open" && (
                            // the front cover: shut over the right-hand page, it swings open over the spine
                            <div className="dl-front" aria-hidden="true">
                                <div className="dl-front-face">
                                    <span className={`dl-front-k ${courier.className}`}>FILE:: N°04</span>
                                    <span className="dl-front-t">Dev Log</span>
                                    <span className={`dl-front-s ${courier.className}`}>NOTES · CODE · GISTS</span>
                                    <span className="dl-front-logo">FVL</span>
                                </div>
                                {/* its inside: navy rim around a blank left page, so it lands looking like the open book */}
                                <div className="dl-front-back">
                                    <div className="dl-front-page">
                                        <div className="snb-sheet snb-left">
                                            <span className="snb-holes" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div className="snb-side snb-side-l">
                            <LogPage
                                list={shown}
                                counts={counts}
                                filter={filter}
                                setFilter={home ? undefined : setFilter}
                                activeKey={activeKey}
                                onPick={pick}
                                notes={notes}
                                home={home}
                            />
                        </div>
                        <div className="snb-side snb-side-r" ref={entryRef}>
                            <EntryPage entry={active} no={activeNo} />
                        </div>
                        {!stack && (
                            <div className="snb-spiral" aria-hidden="true">
                                {Array.from({ length: Math.round(BH / 23) }).map((_, i) => (
                                    <span key={i} className="snb-coil" />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );

    if (home)
        return (
            <>
                {book}
                <style jsx global>
                    {STYLES}
                </style>
            </>
        );

    return (
        <div className="snb-page">
            <PixelField />
            {/* top bar: back, search, count */}
            <div className="snb-bar">
                <Link href="/#snippets" className="snb-back" aria-label="Back to home">
                    <ArrowLeft size={16} strokeWidth={2.4} />
                    <span className={courier.className}>HOME</span>
                </Link>
                <div className="snb-search">
                    <Search size={16} strokeWidth={2.4} />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the log…" aria-label="Search the log" />
                    {search && (
                        <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                            <X size={14} />
                        </button>
                    )}
                </div>
                <span className={`snb-count ${courier.className}`}>
                    {pad2(shown.length)} / {pad2(entries.length)}
                </span>
            </div>
            {book}
            <style jsx global>
                {STYLES}
            </style>
        </div>
    );
}

/* ───────────── styles ───────────── */

const STYLES = `
.snb-page {
    position: relative;
    min-height: 100vh;
    background: transparent;
}
.snb-page, .snb-main {
    --ink: #0d2a42;
    --navy: #1b4f72;
    --sky: #3a99c9;
    --paper: #fbfcfd;
    --rule: 28px;
}

/* ---- floating top bar ---- */
.snb-bar {
    position: sticky;
    top: 18px;
    z-index: 50;
    width: fit-content;
    max-width: calc(100% - 32px);
    margin: 18px auto 0;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px;
    border-radius: 16px;
    background: rgba(251, 252, 253, 0.86);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    box-shadow: 0 0 0 1px rgba(13, 42, 66, 0.08), 0 16px 30px -18px rgba(13, 42, 66, 0.45);
}
.snb-back {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 38px;
    padding: 0 12px;
    border-radius: 11px;
    color: var(--ink);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-decoration: none;
    opacity: 1 !important;
    transition: background 0.2s ease;
}
.snb-back:hover { background: rgba(27, 79, 114, 0.08); }
.snb-search {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 38px;
    width: 340px;
    max-width: 50vw;
    padding: 0 10px 0 12px;
    border-radius: 11px;
    background: rgba(27, 79, 114, 0.07);
    color: var(--navy);
}
.snb-search input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
}
.snb-search input::placeholder { color: rgba(13, 42, 66, 0.45); }
.snb-search button { display: inline-flex; border: 0; background: none; color: var(--navy); cursor: pointer; }
.snb-count {
    padding: 0 10px 0 4px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #3a7ca5;
    white-space: nowrap;
}

/* ---- the desk ---- */
.snb-main {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 34px 12px 40px;
}
.snb-main.is-home { padding: 0; }
.snb-loading {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.24em;
    color: #3a7ca5;
    padding-top: 30vh;
    animation: snb-blink 1.2s ease-in-out infinite;
}
.snb-main.is-home .snb-loading { padding: 80px 0; }
@keyframes snb-blink { 50% { opacity: 0.35; } }

.snb-fit { position: relative; animation: snb-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
@keyframes snb-in { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; } }
.snb-book {
    position: absolute;
    left: 12px;
    top: 12px;
    width: var(--bw);
    height: var(--bh);
    transform-origin: 0 0;
}
.snb-cover {
    position: absolute;
    inset: -10px -11px -12px;
    border-radius: 12px;
    background: linear-gradient(160deg, #1b3d57 0%, #0d2a42 60%, #0a2135 100%);
    box-shadow: 0 40px 60px -30px rgba(13, 42, 66, 0.6), 0 0 0 1px rgba(13, 42, 66, 0.2);
}
.snb-side {
    position: absolute;
    top: 0;
    width: calc((var(--bw) - 40px) / 2);
    height: var(--bh);
}
.snb-side-l { left: 0; }
.snb-side-r { right: 0; }

/* ---- a ruled sheet ---- */
.snb-sheet {
    position: absolute;
    inset: 0;
    overflow: hidden;
    --margin: 64px;
    background-color: var(--paper);
    background-image:
        linear-gradient(90deg, transparent 0, transparent var(--margin), rgba(58, 153, 201, 0.35) var(--margin), rgba(58, 153, 201, 0.35) calc(var(--margin) + 1px), transparent calc(var(--margin) + 1px)),
        repeating-linear-gradient(180deg, transparent 0 calc(var(--rule) - 1px), rgba(58, 153, 201, 0.17) calc(var(--rule) - 1px) var(--rule)),
        linear-gradient(180deg, #fdfefe 0%, #f1f5f8 100%);
    background-position: 0 0, 0 20px, 0 0;
}
.snb-left { border-radius: 5px 2px 2px 5px; box-shadow: inset -22px 0 26px -22px rgba(13, 42, 66, 0.38); }
.snb-right { border-radius: 2px 5px 5px 2px; box-shadow: inset 22px 0 26px -22px rgba(13, 42, 66, 0.38); }
.snb-holes {
    position: absolute;
    top: 14px;
    bottom: 14px;
    width: 8px;
    background: radial-gradient(circle, #c9d6df 0 3px, transparent 3.5px) 0 0 / 8px 22.6px repeat-y;
}
.snb-left .snb-holes { right: 9px; }
.snb-right .snb-holes { left: 9px; }
.snb-body {
    position: absolute;
    inset: 36px 40px 30px 84px;
    display: flex;
    flex-direction: column;
    min-height: 0;
}
.snb-right .snb-body { inset: 36px 36px 30px 90px; }
.snb-kicker {
    display: block;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.22em;
    color: #3a7ca5;
}

/* ---- the log ---- */
.snb-index-head { margin-bottom: 8px; }
.snb-index-title {
    margin: 2px 0 0;
    font-size: 46px;
    line-height: 56px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--ink);
}
.dl-filters { display: flex; flex-wrap: wrap; gap: 6px; margin: 2px 0 10px; }
.dl-filters button {
    height: 28px;
    padding: 0 11px;
    border: 1.5px solid rgba(27, 79, 114, 0.25);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.7);
    color: var(--navy);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.14em;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}
.dl-filters button span { opacity: 0.6; margin-left: 2px; }
.dl-filters button:hover { border-color: var(--navy); }
.dl-filters button.is-on { background: var(--ink); border-color: var(--ink); color: #e9f4fa; }
.dl-filters button.is-on span { opacity: 0.75; }
.snb-index {
    list-style: none;
    margin: 0 -10px;
    padding: 0;
    flex: 0 1 auto;
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: thin;
    /* the list fades out above the dev notes instead of cutting a row in half */
    padding-bottom: 22px;
    -webkit-mask-image: linear-gradient(180deg, #000 calc(100% - 30px), transparent);
    mask-image: linear-gradient(180deg, #000 calc(100% - 30px), transparent);
}
.snb-fit.is-stack .snb-index { -webkit-mask-image: none; mask-image: none; padding-bottom: 0; }
.dl-month {
    padding: 10px 10px 2px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.24em;
    color: rgba(27, 79, 114, 0.55);
}
.dl-month:first-child { padding-top: 0; }
.snb-entry {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    height: 38px;
    padding: 0 10px;
    border: 0;
    background: none;
    color: var(--ink);
    text-align: left;
    cursor: pointer;
    isolation: isolate;
}
.snb-entry::before {
    content: "";
    position: absolute;
    inset: 8px 2px 6px;
    z-index: -1;
    border-radius: 6px 12px 8px 14px;
    background: rgba(58, 153, 201, 0.24);
    transform: scaleX(0) skewX(-8deg);
    transform-origin: left center;
    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.snb-entry:hover::before { transform: scaleX(1) skewX(-8deg); background: rgba(58, 153, 201, 0.12); }
.snb-entry.is-on::before { transform: scaleX(1) skewX(-8deg); background: rgba(58, 153, 201, 0.26); }
.dl-date { width: 50px; flex: none; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; color: #3a7ca5; }
.snb-entry-title {
    font-size: 15.5px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
}
.snb-entry.is-on .snb-entry-title { font-weight: 800; }
.snb-entry-dots {
    flex: 1;
    min-width: 16px;
    height: 2px;
    align-self: center;
    margin-top: 6px;
    background: radial-gradient(circle, rgba(27, 79, 114, 0.35) 1px, transparent 1.4px) 0 0 / 7px 2px repeat-x;
}
.snb-index-empty { padding: 16px 10px; font-size: 12px; letter-spacing: 0.18em; color: #3a7ca5; }

/* kind stamps: NOTE / CODE / GIST, like an ink stamp in the margin */
.dl-stamp {
    --st: #1b4f72;
    flex: none;
    padding: 1px 6px 0;
    border: 1.5px solid var(--st);
    border-radius: 4px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.14em;
    line-height: 16px;
    color: var(--st);
    transform: rotate(-3deg);
    opacity: 0.85;
}
.dl-stamp.is-note { --st: #b0641a; }
.dl-stamp.is-code { --st: #1b4f72; }
.dl-stamp.is-gist { --st: #2b7a4b; }
.dl-stamp.is-big { font-size: 11.5px; padding: 2px 8px 1px; line-height: 18px; opacity: 1; }

/* ---- dev notes ---- */
.snb-notes { padding-top: 16px; border-top: 2px dashed rgba(27, 79, 114, 0.2); margin-top: auto; flex: none; }
.snb-postits { display: flex; gap: 14px; margin-top: 14px; }
.snb-postit {
    --pc: #3a99c9;
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    max-width: 160px;
    height: 118px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 16px 12px 10px;
    border: 0;
    border-radius: 2px 2px 14px 2px;
    background: color-mix(in srgb, var(--pc) 20%, #fffdf6);
    box-shadow: 0 10px 16px -10px rgba(13, 42, 66, 0.45), inset 0 -10px 14px -12px rgba(13, 42, 66, 0.25);
    color: #0d2a42;
    text-align: left;
    cursor: pointer;
    transform: rotate(var(--rot, -2deg));
    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease;
}
.snb-postit:hover, .snb-postit.is-on { transform: rotate(0deg) translateY(-6px); box-shadow: 0 18px 24px -14px rgba(13, 42, 66, 0.5); }
.snb-postit.is-on { outline: 2px solid color-mix(in srgb, var(--pc) 70%, #0d2a42); outline-offset: 3px; }
.snb-tape {
    position: absolute;
    top: -9px;
    left: 50%;
    width: 52px;
    height: 18px;
    margin-left: -26px;
    background: rgba(255, 255, 255, 0.62);
    box-shadow: 0 1px 2px rgba(13, 42, 66, 0.12);
    transform: rotate(-4deg);
}
.snb-postit-type { font-size: 10px; font-weight: 700; letter-spacing: 0.18em; color: color-mix(in srgb, var(--pc) 70%, #0d2a42); }
.snb-postit-title {
    font-size: 13.5px;
    font-weight: 800;
    line-height: 1.3;
    color: #0d2a42;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
.snb-postit-date { margin-top: auto; font-size: 10px; font-weight: 700; letter-spacing: 0.14em; color: rgba(13, 42, 66, 0.5); }

/* ---- the open entry ---- */
.dl-open { animation: dl-page 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; }
@keyframes dl-page { from { opacity: 0; transform: translateX(14px) rotate(0.4deg); } to { opacity: 1; transform: none; } }
.snb-entry-meta {
    display: flex;
    justify-content: space-between;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.2em;
    color: #3a7ca5;
    line-height: var(--rule);
}
.snb-title {
    margin: 4px 0 8px;
    font-size: 30px;
    line-height: 36px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--ink);
}
.snb-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.snb-lang {
    font-size: 10.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding: 3px 9px;
    border-radius: 6px;
    background: var(--navy);
    color: #e9f4fa;
}
.snb-cat { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(13, 42, 66, 0.5); margin-right: 4px; }
.snb-tag {
    padding: 2px 9px;
    border: 1.5px solid rgba(27, 79, 114, 0.3);
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--navy);
    background: rgba(255, 255, 255, 0.7);
}
.dl-read {
    flex: 1;
    min-height: 0;
    margin: 14px -8px 0 0;
    padding: 0 8px 4px 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
    scrollbar-width: thin;
}
.dl-text p {
    margin: 0;
    font-size: 15px;
    line-height: var(--rule);
    color: #2d4a60;
    white-space: pre-wrap;
    word-break: break-word;
}
.dl-text p.dl-gap { height: 10px; }
.dl-text p.dl-h { font-weight: 800; color: var(--ink); }
.dl-text p.dl-li { padding-left: 14px; text-indent: -14px; }
.dl-inline { padding: 1px 6px; border-radius: 5px; background: rgba(27, 79, 114, 0.09); font-size: 0.86em; color: var(--ink); }
.dl-actions { display: flex; flex-wrap: wrap; gap: 10px; padding-top: 14px; flex: none; }
.dl-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 36px;
    padding: 0 16px;
    border: 2px solid var(--ink);
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font-size: 13.5px;
    font-weight: 800;
    text-decoration: none;
    cursor: pointer;
    opacity: 1 !important;
    transition: background 0.25s ease, color 0.25s ease, transform 0.25s ease;
}
.dl-btn:hover { background: var(--ink); color: #e9f4fa; transform: translateY(-1px); }
.dl-btn.is-done { background: #8fd3b0; border-color: #8fd3b0; color: #0d2a42; }

/* ---- code card ---- */
.snb-code {
    flex: none;
    display: flex;
    flex-direction: column;
    border-radius: 10px;
    background: #0d2a42;
    box-shadow: 0 14px 22px -14px rgba(13, 42, 66, 0.55);
    overflow: hidden;
}
.snb-code-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px 7px 14px; border-bottom: 1px solid rgba(233, 244, 250, 0.1); }
.dl-code-label { font-size: 11px; font-weight: 700; letter-spacing: 0.14em; color: rgba(233, 244, 250, 0.6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.snb-copy {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    padding: 0 11px;
    border: 0;
    border-radius: 999px;
    background: #e9f4fa;
    color: #0d2a42;
    font-size: 12px;
    font-weight: 800;
    cursor: pointer;
    flex: none;
}
.snb-copy.is-done { background: #8fd3b0; }
.snb-code pre {
    margin: 0;
    padding: 12px 14px 16px;
    max-height: 420px;
    overflow: auto;
    font-size: 12px;
    line-height: 1.65;
    color: #dce9f2;
    white-space: pre;
    scrollbar-width: thin;
    scrollbar-color: rgba(233, 244, 250, 0.25) transparent;
}
.snb-code .tok-keyword { color: #7cc4ea; }
.snb-code .tok-string { color: #f2c48d; }
.snb-code .tok-function { color: #a5e3c1; }
.snb-code .tok-number { color: #f29e8d; }
.snb-code .tok-comment { color: #6f8ea6; font-style: italic; }

/* ---- spiral ---- */
.snb-spiral {
    position: absolute;
    left: 50%;
    top: 16px;
    bottom: 16px;
    width: 54px;
    margin-left: -27px;
    z-index: 8;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    pointer-events: none;
}
.snb-coil {
    display: block;
    height: 10px;
    border-radius: 7px;
    border: 2.6px solid #2c4356;
    border-left-color: #5d7487;
    border-right-color: #5d7487;
    box-shadow: 0 2px 2px rgba(13, 42, 66, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.25);
    transform: rotate(-8deg);
}

/* ---- stacked (phones / small tablets) ---- */
.snb-fit.is-stack { width: 100%; max-width: 600px; }
.snb-fit.is-stack .snb-book { position: relative; left: 0; top: 0; width: 100%; height: auto; display: flex; flex-direction: column; gap: 18px; }
.snb-fit.is-stack .snb-side { position: relative; width: 100%; height: auto; scroll-margin-top: 90px; }
.snb-fit.is-stack .snb-sheet { position: relative; border-radius: 8px; box-shadow: 0 24px 36px -24px rgba(13, 42, 66, 0.5), 0 0 0 1px rgba(13, 42, 66, 0.08); --margin: 38px; }
.snb-fit.is-stack .snb-holes { display: none; }
.snb-fit.is-stack .snb-body, .snb-fit.is-stack .snb-right .snb-body { position: relative; inset: auto; padding: 26px 20px 24px 52px; }
.snb-fit.is-stack .snb-index { overflow: visible; }
.snb-fit.is-stack .snb-entry { height: auto; min-height: 42px; padding-top: 8px; padding-bottom: 8px; align-items: flex-start; }
.snb-fit.is-stack .snb-entry::before { inset: 4px 2px; }
.snb-fit.is-stack .snb-entry-title { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; line-height: 1.3; flex: 1; }
.snb-fit.is-stack .snb-entry-dots { display: none; }
.snb-fit.is-stack .dl-date, .snb-fit.is-stack .dl-stamp { margin-top: 2px; }
.snb-fit.is-stack .snb-index-title { font-size: 38px; }
.snb-fit.is-stack .snb-title { font-size: 24px; line-height: 30px; }
.snb-fit.is-stack .dl-read { overflow: visible; margin-right: 0; padding-right: 0; }
.snb-fit.is-stack .snb-notes { margin-top: 20px; }
.snb-fit.is-stack .snb-code pre { max-height: 360px; }
.snb-fit.is-stack .snb-postits { flex-wrap: wrap; }
.snb-fit.is-stack .snb-postit { flex: 1 1 120px; }
@media (max-width: 600px) {
    .snb-bar { flex-wrap: wrap; justify-content: center; }
    .snb-search { order: 3; width: 100%; max-width: none; }
    .dl-date { width: 46px; font-size: 11px; }
}

/* ---- homepage opening: shut and centred → grows to full size → the cover swings open ---- */
.dl-intro .snb-book { perspective: 2600px; }
.dl-intro.is-closed .snb-book {
    translate: var(--cx) var(--cy);
    scale: ${CLOSED_K};
}
.dl-intro.is-opening .snb-book { animation: dl-arrive ${INTRO_MS}ms both; }
@keyframes dl-arrive {
    0%, 12% {
        translate: var(--cx) var(--cy);
        scale: ${CLOSED_K};
        animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
    }
    42% {
        translate: var(--mx) 0;
        scale: 1;
        animation-timing-function: cubic-bezier(0.55, 0.05, 0.3, 1);
    }
    100% { translate: 0 0; scale: 1; }
}
.dl-front {
    position: absolute;
    top: -10px;
    bottom: -12px;
    left: calc(var(--bw) / 2);
    width: calc(var(--bw) / 2 + 11px);
    z-index: 20;
    transform-origin: 0 50%;
    transform-style: preserve-3d;
    transition: transform 1.25s cubic-bezier(0.55, 0.05, 0.3, 1) ${Math.round(INTRO_MS * 0.42)}ms;
}
.dl-intro.is-opening .dl-front { transform: rotateY(-180deg); }
.dl-front-face,
.dl-front-back {
    position: absolute;
    inset: 0;
    border-radius: 4px 12px 12px 4px;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
}
.dl-front-face {
    display: flex;
    flex-direction: column;
    padding: 64px 56px 48px 72px;
    color: #e9f4fa;
    background: radial-gradient(120% 70% at 85% 10%, rgba(70, 193, 230, 0.18), transparent 60%),
        linear-gradient(160deg, #1f4663 0%, #0d2a42 60%, #0a2135 100%);
    box-shadow: inset 8px 0 12px -8px rgba(0, 0, 0, 0.5), 0 40px 60px -30px rgba(13, 42, 66, 0.6);
}
.dl-front-face::before {
    content: "";
    position: absolute;
    inset: 22px 22px 22px 30px;
    border: 1.5px dashed rgba(233, 244, 250, 0.28);
    border-radius: 10px;
    pointer-events: none;
}
.dl-front-k { font-size: 13px; font-weight: 700; letter-spacing: 0.24em; color: #8fc3dc; }
.dl-front-t { margin-top: 18px; font-size: 64px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; }
.dl-front-s { margin-top: 16px; font-size: 12.5px; letter-spacing: 0.22em; color: rgba(233, 244, 250, 0.65); }
.dl-front-logo {
    margin-top: auto;
    align-self: flex-end;
    font-size: 40px;
    font-weight: 900;
    letter-spacing: 0.06em;
    color: rgba(233, 244, 250, 0.22);
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.08), 0 -1px 0 rgba(0, 0, 0, 0.35);
}
.dl-front-back {
    transform: rotateY(180deg);
    border-radius: 12px 4px 4px 12px;
    background: linear-gradient(200deg, #1b3d57 0%, #0d2a42 70%);
}
/* the blank page inside the cover lines up with the real left page once it lands */
.dl-front-page { position: absolute; left: 11px; top: 10px; width: calc((var(--bw) - 40px) / 2); height: var(--bh); }
/* once it has landed, the real left half takes over and its entries fade in through it */
.dl-intro.is-opening .dl-front-back { opacity: 0; transition: opacity 0.45s ease ${INTRO_MS}ms; }
/* shut, only the right half of the book exists: the back cover's left half and the left page appear as it lands */
.dl-intro .snb-cover { transition: clip-path 0s linear ${INTRO_MS}ms; }
.dl-intro.is-closed .snb-cover { clip-path: inset(-40px -40px -40px 50%); }
.dl-intro.is-opening .snb-cover { clip-path: inset(-40px -40px -40px 0); }
.dl-intro .snb-side-l { transition: opacity 0s linear ${INTRO_MS}ms; }
.dl-intro.is-closed .snb-side-l { opacity: 0; }
.dl-intro.is-closed .snb-spiral, .dl-intro.is-opening .snb-spiral { z-index: 21; }

@media (prefers-reduced-motion: reduce) {
    .dl-open, .snb-fit { animation: none; }
}

/* ---- dark mode: night paper notebook, light ink (post-its keep their colour) ---- */
:root.dark .snb-page,
:root.dark .snb-main {
    --ink: #e9eef2;
    --navy: #cfe0ec;
    --sky: #8fbbd8;
    --paper: #13181c;
}
:root.dark .snb-bar {
    background: rgba(20, 25, 29, 0.88);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 16px 30px -18px rgba(0, 0, 0, 0.9);
}
:root.dark .snb-back:hover { background: rgba(143, 187, 216, 0.1); }
:root.dark .snb-search { background: rgba(143, 187, 216, 0.1); }
:root.dark .snb-search input::placeholder { color: rgba(233, 238, 242, 0.45); }
:root.dark .snb-count,
:root.dark .snb-loading,
:root.dark .snb-kicker,
:root.dark .dl-date,
:root.dark .snb-index-empty,
:root.dark .snb-entry-meta { color: #8fbbd8; }
:root.dark .dl-month { color: rgba(143, 187, 216, 0.6); }
:root.dark .snb-sheet {
    background-image:
        linear-gradient(90deg, transparent 0, transparent var(--margin), rgba(143, 187, 216, 0.28) var(--margin), rgba(143, 187, 216, 0.28) calc(var(--margin) + 1px), transparent calc(var(--margin) + 1px)),
        repeating-linear-gradient(180deg, transparent 0 calc(var(--rule) - 1px), rgba(143, 187, 216, 0.09) calc(var(--rule) - 1px) var(--rule)),
        linear-gradient(180deg, #171d22 0%, #11161a 100%);
}
:root.dark .snb-left { box-shadow: inset -22px 0 26px -22px rgba(0, 0, 0, 0.85); }
:root.dark .snb-right { box-shadow: inset 22px 0 26px -22px rgba(0, 0, 0, 0.85); }
:root.dark .snb-holes { background: radial-gradient(circle, #050709 0 3px, transparent 3.5px) 0 0 / 8px 22.6px repeat-y; }
:root.dark .snb-entry-dots { background: radial-gradient(circle, rgba(143, 187, 216, 0.35) 1px, transparent 1.4px) 0 0 / 7px 2px repeat-x; }
:root.dark .snb-notes { border-color: rgba(255, 255, 255, 0.12); }
:root.dark .snb-cat { color: rgba(233, 238, 242, 0.45); }
:root.dark .snb-tag,
:root.dark .dl-filters button { border-color: rgba(143, 187, 216, 0.35); background: rgba(143, 187, 216, 0.08); }
:root.dark .dl-filters button.is-on { background: var(--ink); border-color: var(--ink); color: #0d2a42; }
:root.dark .dl-text p { color: #b9c7d2; }
:root.dark .dl-inline { background: rgba(143, 187, 216, 0.14); }
:root.dark .dl-stamp.is-note { --st: #f0b46e; }
:root.dark .dl-stamp.is-code { --st: #8fbbd8; }
:root.dark .dl-stamp.is-gist { --st: #7fd1a0; }
:root.dark .dl-btn:hover { color: #0d2a42; }
:root.dark .snb-fit.is-stack .snb-sheet { box-shadow: 0 24px 36px -24px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(255, 255, 255, 0.07); }
:root.dark .snb-code { box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 14px 22px -14px rgba(0, 0, 0, 0.9); }
:root.dark .snb-lang { color: #0d2a42; }
`;
