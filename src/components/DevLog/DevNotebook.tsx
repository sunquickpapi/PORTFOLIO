"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Courier_Prime, JetBrains_Mono } from "next/font/google";
import { ArrowLeft, ArrowRight, Check, Copy, Lock, Search, X } from "lucide-react";
import { highlight } from "@/lib/highlight";
import PixelField from "@/components/Home/PixelField";

const courier = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "600"], display: "swap" });

/* ───────────── data: "Today I Learned" lines and dev notes ───────────── */

export interface Til {
    id: string;
    learned_on: string; // yyyy-mm-dd
    text: string;
    code: string | null;
    lang: string | null;
}

export interface Note {
    id: string;
    title: string;
    content: string;
    type: string;
    color: string;
    pinned: boolean;
    is_public?: boolean;
    created_at: string;
}

const getJson = (u: string) =>
    fetch(u)
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => (Array.isArray(d) ? d : []))
        .catch(() => []);

/* ───────────── helpers ───────────── */

const pad2 = (n: number) => String(n).padStart(2, "0");
// TIL dates are plain days (no time), so read them as local dates
const day = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00`) : new Date(d));
const dayMonth = (d: string) => day(d).toLocaleDateString("en-US", { month: "short", day: "2-digit" }).toUpperCase();
const fullDate = (d: string) => day(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }).toUpperCase();
const monthKey = (d: string) => day(d).toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();

const CLOSED_K = 0.84; // the shut notebook is drawn a bit smaller
const INTRO_MS = 2300; // the whole opening, start to finish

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

/** A dark code card with its own Copy button. `tiny` is the small one under a TIL line. */
function CodeBlock({ code, label, tiny = false }: { code: string; label?: string | null; tiny?: boolean }) {
    const { done, copy } = useCopy();
    const html = useMemo(() => highlight(code.replace(/\s+$/, "")), [code]);
    return (
        <div className={`snb-code ${tiny ? "is-tiny" : ""}`}>
            <div className="snb-code-bar">
                <span className={`dl-code-label ${courier.className}`}>{(label || "CODE").toUpperCase()}</span>
                <button type="button" className={`snb-copy ${done ? "is-done" : ""}`} onClick={() => copy(code)} aria-label={done ? "Copied" : "Copy code"}>
                    {done ? <Check size={12} strokeWidth={2.6} /> : <Copy size={12} strokeWidth={2.4} />}
                    {done ? "Copied" : "Copy"}
                </button>
            </div>
            <pre className={mono.className}>
                <code dangerouslySetInnerHTML={{ __html: html }} />
            </pre>
        </div>
    );
}

/** `inline code` and **bold** inside a line of text. */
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

/* ───────────── left page: the diary ───────────── */

function DiaryPage({ list, total, home, searching }: { list: Til[]; total: number; home?: boolean; searching?: boolean }) {
    return (
        <div className="snb-sheet snb-left">
            <span className="snb-holes" aria-hidden="true" />
            <div className="snb-body">
                <header className="snb-index-head">
                    <span className={`snb-kicker ${courier.className}`}>{home ? "FILE:: N°04 · DEV DIARY" : `DEV DIARY · ${pad2(total)} ENTRIES`}</span>
                    <h2 className="snb-index-title">Today I Learned</h2>
                </header>

                <ol className={`til-list ${home ? "is-home" : ""}`}>
                    {list.map((t, i) => {
                        const m = monthKey(t.learned_on);
                        const showMonth = !home && (i === 0 || m !== monthKey(list[i - 1].learned_on));
                        return (
                            <Fragment key={t.id}>
                                {showMonth && <li className={`dl-month ${courier.className}`}>{m}</li>}
                                <li className="til-item">
                                    <span className={`dl-date ${courier.className}`} title={fullDate(t.learned_on)}>
                                        {dayMonth(t.learned_on)}
                                    </span>
                                    <div className="til-main">
                                        <p className="til-text">
                                            <Inline text={t.text} />
                                        </p>
                                        {t.code && <CodeBlock code={t.code} label={t.lang} tiny />}
                                    </div>
                                </li>
                            </Fragment>
                        );
                    })}
                    {list.length === 0 && (
                        <li className={`snb-index-empty ${courier.className}`}>
                            {searching ? "NOTHING MATCHES. TRY ANOTHER WORD." : "THE FIRST THING I LEARN GOES HERE."}
                        </li>
                    )}
                </ol>
            </div>
        </div>
    );
}

/* ───────────── full page, left: the index of entries ───────────── */

const plain = (t: string) => t.replace(/`([^`]+)`/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1");

function IndexPage({
    list,
    total,
    activeId,
    onPick,
    searching,
}: {
    list: Til[];
    total: number;
    activeId?: string;
    onPick: (t: Til) => void;
    searching: boolean;
}) {
    return (
        <div className="snb-sheet snb-left">
            <span className="snb-holes" aria-hidden="true" />
            <div className="snb-body">
                <header className="snb-index-head">
                    <span className={`snb-kicker ${courier.className}`}>DEV DIARY · VOL. 01 · {pad2(total)} ENTRIES</span>
                    <h2 className="snb-index-title">Index</h2>
                </header>
                <ol className="snb-index">
                    {list.map((t, i) => (
                        <li key={t.id}>
                            <button
                                type="button"
                                className={`snb-entry ${t.id === activeId ? "is-on" : ""}`}
                                onClick={() => onPick(t)}
                                aria-current={t.id === activeId}
                            >
                                <span className={`snb-entry-no ${courier.className}`}>{pad2(i + 1)}</span>
                                <span className="snb-entry-title">{plain(t.text)}</span>
                                <span className="snb-entry-dots" aria-hidden="true" />
                                <span className={`snb-entry-tag ${courier.className}`}>{t.lang ? t.lang.toUpperCase() : dayMonth(t.learned_on)}</span>
                            </button>
                        </li>
                    ))}
                    {list.length === 0 && (
                        <li className={`snb-index-empty ${courier.className}`}>
                            {searching ? "NOTHING MATCHES. TRY ANOTHER WORD." : "THE FIRST THING I LEARN GOES HERE."}
                        </li>
                    )}
                </ol>
            </div>
        </div>
    );
}

/* ───────────── full page, right: the whole entry ───────────── */

function EntryPage({ entry, no, count, onStep }: { entry?: Til; no: number; count: number; onStep: (dir: 1 | -1) => void }) {
    return (
        <div className="snb-sheet snb-right">
            <span className="snb-holes" aria-hidden="true" />
            {entry ? (
                <div className="snb-body dl-open" key={entry.id}>
                    <div className={`snb-entry-meta ${courier.className}`}>
                        <span>ENTRY No. {pad2(no)}</span>
                        <span>{fullDate(entry.learned_on)}</span>
                    </div>
                    <span className={`til-kicker ${courier.className}`}>TODAY I LEARNED</span>
                    <h3 className="til-big">
                        <Inline text={entry.text} />
                    </h3>
                    {entry.code && (
                        <div className="dl-read">
                            <CodeBlock code={entry.code} label={entry.lang} />
                        </div>
                    )}
                    {count > 1 && (
                        <nav className={`til-nav ${courier.className}`} aria-label="Entries">
                            <button type="button" onClick={() => onStep(-1)} aria-label="Previous entry">
                                <ArrowLeft size={14} strokeWidth={2.6} /> PREV
                            </button>
                            <span>
                                {pad2(no)} / {pad2(count)}
                            </span>
                            <button type="button" onClick={() => onStep(1)} aria-label="Next entry">
                                NEXT <ArrowRight size={14} strokeWidth={2.6} />
                            </button>
                        </nav>
                    )}
                </div>
            ) : (
                <div className="snb-body snb-blank" />
            )}
        </div>
    );
}

/* ───────────── dev notes: sticky notes, a popup for public ones, a lock for private ones ───────────── */

const isPrivate = (n: Note) => n.is_public === false;

/** One sticky note. Private ones show a padlock and, when tapped, flash a lock instead of opening. */
function Sticky({
    note,
    rot,
    style,
    className = "",
    onOpen,
}: {
    note: Note;
    rot: number;
    style?: React.CSSProperties;
    className?: string;
    onOpen: (n: Note) => void;
}) {
    const [locked, setLocked] = useState(0);
    useEffect(() => {
        if (!locked) return;
        const id = window.setTimeout(() => setLocked(0), 1400);
        return () => window.clearTimeout(id);
    }, [locked]);
    const priv = isPrivate(note);
    return (
        <button
            type="button"
            className={`snb-postit ${priv ? "is-private" : ""} ${className}`}
            style={{ ...style, ["--pc" as string]: note.color || "#3A99C9", ["--rot" as string]: `${rot}deg` }}
            onClick={() => (priv ? setLocked(Date.now()) : onOpen(note))}
            aria-label={priv ? `${note.title} (private note)` : `Open note: ${note.title}`}
        >
            <span className="snb-tape" aria-hidden="true" />
            <span className={`snb-postit-type ${courier.className}`}>
                {(note.type || "note").toUpperCase()}
                {priv && <Lock size={11} strokeWidth={2.6} className="snb-postit-lock" aria-hidden="true" />}
            </span>
            <span className="snb-postit-title">{note.title}</span>
            <span className={`snb-postit-date ${courier.className}`}>{dayMonth(note.created_at)}</span>
            {locked > 0 && (
                <span key={locked} className="np-lock" role="status">
                    <span className="np-lock-badge">
                        <Lock size={20} strokeWidth={2.6} />
                    </span>
                    <span className={`np-lock-text ${courier.className}`}>PRIVATE NOTE</span>
                </span>
            )}
        </button>
    );
}

/** A public note opened: the sticky note grows into a big one with the whole text. */
function NotePopup({ note, onClose }: { note: Note; onClose: () => void }) {
    const { done, copy } = useCopy();
    useEffect(() => {
        const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", key);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", key);
            document.body.style.overflow = prev;
        };
    }, [onClose]);
    return (
        <div className="np-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={note.title}>
            <div className="np-card" style={{ ["--pc" as string]: note.color || "#3A99C9" }} onClick={(e) => e.stopPropagation()}>
                <span className="snb-tape np-tape" aria-hidden="true" />
                <button type="button" className="np-close" onClick={onClose} aria-label="Close note">
                    <X size={18} strokeWidth={2.6} />
                </button>
                <div className={`np-meta ${courier.className}`}>
                    <span>{(note.type || "note").toUpperCase()}</span>
                    <span>{fullDate(note.created_at)}</span>
                </div>
                <h3 className="np-title">{note.title}</h3>
                <div className="np-body">
                    <Body text={note.content || ""} />
                </div>
                <div className="np-actions">
                    <button type="button" className={`dl-btn ${done ? "is-done" : ""}`} onClick={() => copy(note.content || note.title)}>
                        {done ? <Check size={14} strokeWidth={2.6} /> : <Copy size={14} strokeWidth={2.4} />}
                        {done ? "Copied" : "Copy note"}
                    </button>
                </div>
            </div>
        </div>
    );
}

// a steady "random" number for a note (same spot and tilt on every visit)
const seeded = (key: string, salt: number) => {
    let h = 2166136261 ^ salt;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
    return ((h >>> 0) % 10000) / 10000;
};

/* ───────────── homepage, right: dev notes on the page ───────────── */

function NotesPage({ notes, onOpen }: { notes: Note[]; onOpen: (n: Note) => void }) {
    return (
        <div className="snb-sheet snb-right">
            <span className="snb-holes" aria-hidden="true" />
            <div className="snb-body">
                <header className="snb-index-head">
                    <span className={`snb-kicker ${courier.className}`}>DEV NOTES · {pad2(notes.length)}</span>
                    <h2 className="snb-index-title">Dev Notes</h2>
                </header>
                {notes.length > 0 ? (
                    <div className="dn-wall is-home">
                        {notes.slice(0, 4).map((n, i) => (
                            <Sticky key={n.id} note={n} rot={[-2.5, 2, -1.5, 1.5][i % 4]} onOpen={onOpen} />
                        ))}
                    </div>
                ) : (
                    <p className={`snb-index-empty ${courier.className}`}>NO NOTES PINNED YET.</p>
                )}
                {notes.length > 4 && (
                    <p className={`dn-more ${courier.className}`}>
                        + {notes.length - 4} MORE ON THE <Link href="/snippets">DIARY PAGE →</Link>
                    </p>
                )}
            </div>
        </div>
    );
}

/* ───────────── the notebook ───────────── */

const NOTE = 150; // a desk sticky note, in px
const SIDE_MIN = 1180; // from this width the notes sit beside the book; narrower, under it

/**
 * The dev diary. Full page: an open spiral notebook with the index of "Today I Learned" entries on
 * the left page and the picked entry in full on the right, with the dev notes scattered on the desk
 * around it. Homepage (`home`): the latest lines on the left page and the notes on the right, and
 * the notebook arrives shut and opens its cover once.
 */
export default function DevNotebook({ home = false }: { home?: boolean }) {
    const BW = home ? 1080 : 1180;
    const BH = home ? 580 : 700;
    const [tils, setTils] = useState<Til[]>([]);
    const [notes, setNotes] = useState<Note[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [activeId, setActiveId] = useState<string>();
    const [popup, setPopup] = useState<Note>();
    const [scale, setScale] = useState(1);
    const [stack, setStack] = useState(false);
    const [deskW, setDeskW] = useState(0);
    // homepage only: the notebook arrives shut and its cover swings open once, when the section comes into view
    const [intro, setIntro] = useState<"closed" | "opening" | "open">(home ? "closed" : "open");
    const fitRef = useRef<HTMLDivElement>(null);
    const entryRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let live = true;
        Promise.all([getJson("/api/til"), getJson("/api/notes")])
            .then(([t, n]) => {
                if (!live) return;
                setTils(t as Til[]);
                setNotes((n as Note[]).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned)));
            })
            .finally(() => live && setLoading(false));
        return () => {
            live = false;
        };
    }, []);

    // fit the notebook to the space (leaving room on the desk for the notes); narrow screens stack the pages
    useEffect(() => {
        const fit = () => {
            const narrow = window.innerWidth < 900;
            setStack(narrow);
            const W = fitRef.current?.clientWidth || window.innerWidth;
            setDeskW(W);
            if (narrow) return;
            const side = !home && W >= SIDE_MIN;
            const w = W - 24 - (side ? 2 * (NOTE + 34) : 0);
            const room = home ? window.innerHeight - 124 - 40 - 130 : window.innerHeight - 130;
            setScale(Math.max(0.55, Math.min(1, w / (BW + 24), room / (BH + 24))));
        };
        fit();
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, [loading, home, BW, BH]);

    // the cover opening: once, when most of the section is on screen
    useEffect(() => {
        if (!home || loading || intro !== "closed") return;
        const el = fitRef.current;
        if (!el) return;
        if (stack || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            // no opening on phones (pages stacked) or with reduced motion: straight to the open notebook
            const id = requestAnimationFrame(() => setIntro("open"));
            return () => cancelAnimationFrame(id);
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

    const q = search.trim().toLowerCase();
    const shownTils = useMemo(() => {
        if (home) return tils.slice(0, 5);
        if (!q) return tils;
        return tils.filter((t) => [t.text, t.code, t.lang].some((v) => (v || "").toLowerCase().includes(q)));
    }, [tils, q, home]);

    const active = shownTils.find((t) => t.id === activeId) || shownTils[0];
    const activeIdx = active ? shownTils.indexOf(active) : -1;

    const pick = useCallback(
        (t: Til) => {
            setActiveId(t.id);
            if (stack) entryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        },
        [stack],
    );
    const step = useCallback(
        (dir: 1 | -1) => {
            if (!shownTils.length) return;
            const i = Math.max(0, activeIdx);
            setActiveId(shownTils[(i + dir + shownTils.length) % shownTils.length].id);
        },
        [shownTils, activeIdx],
    );

    // ↑ / ↓ walk through the index (full page)
    useEffect(() => {
        if (home || popup) return;
        const key = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement)?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA") return;
            if (e.key === "ArrowDown" || e.key === "ArrowRight") {
                e.preventDefault();
                step(1);
            } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
                e.preventDefault();
                step(-1);
            }
        };
        window.addEventListener("keydown", key);
        return () => window.removeEventListener("keydown", key);
    }, [home, popup, step]);

    // where each dev note lies on the desk: beside the book on wide screens, in a loose row under it otherwise
    const bookW = (BW + 24) * scale;
    const bookH = (BH + 24) * scale;
    const sideMode = !home && !stack && deskW >= SIDE_MIN;
    const desk = useMemo(() => {
        if (home || stack || !notes.length || !deskW) return { spots: [] as { x: number; y: number; r: number }[], below: 0 };
        const left = (deskW - bookW) / 2;
        if (sideMode) {
            const sides = [notes.filter((_, i) => i % 2 === 0), notes.filter((_, i) => i % 2 === 1)];
            const spots: { x: number; y: number; r: number }[] = [];
            notes.forEach((n, i) => {
                const side = i % 2;
                const k = Math.floor(i / 2);
                const per = sides[side].length;
                const slot = bookH / per;
                const jx = seeded(n.id, 1) * 46 - 18; // a little onto the cover sometimes
                const jy = (seeded(n.id, 2) - 0.5) * Math.min(60, slot * 0.5);
                const x = side === 0 ? left - NOTE - 16 + jx : left + bookW + 16 - jx;
                const y = 34 + k * slot + (slot - NOTE) / 2 + jy;
                spots.push({ x, y: Math.max(8, y), r: seeded(n.id, 3) * 16 - 8 });
            });
            return { spots, below: 0 };
        }
        // under the book: a loose, slightly overlapping row (wrapping if there are many)
        const gap = 18;
        const perRow = Math.max(1, Math.floor((deskW - 40) / (NOTE + gap)));
        const rows = Math.ceil(notes.length / perRow);
        const spots = notes.map((n, i) => {
            const row = Math.floor(i / perRow);
            const inRow = Math.min(perRow, notes.length - row * perRow);
            const rowW = inRow * NOTE + (inRow - 1) * gap;
            const col = i % perRow;
            return {
                x: (deskW - rowW) / 2 + col * (NOTE + gap) + (seeded(n.id, 1) - 0.5) * 14,
                y: 34 + bookH + 34 + row * (NOTE + 26) + (seeded(n.id, 2) - 0.5) * 18,
                r: seeded(n.id, 3) * 14 - 7,
            };
        });
        return { spots, below: rows * (NOTE + 26) + 30 };
    }, [home, stack, notes, deskW, bookW, bookH, sideMode]);

    const book = (
        <div ref={fitRef} className={`snb-main ${home ? "is-home" : ""}`} style={desk.below ? { paddingBottom: 40 + desk.below } : undefined}>
            {loading ? (
                <p className={`snb-loading ${courier.className}`}>OPENING THE NOTEBOOK…</p>
            ) : (
                <>
                    <div
                        className={`snb-fit ${stack ? "is-stack" : ""} ${!stack && intro !== "open" ? `dl-intro is-${intro}` : ""}`}
                        style={
                            stack
                                ? undefined
                                : {
                                      height: bookH,
                                      width: bookW,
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
                                        <span className="dl-front-t">Dev Diary</span>
                                        <span className={`dl-front-s ${courier.className}`}>TODAY I LEARNED · DEV NOTES</span>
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
                                {home ? (
                                    <DiaryPage list={shownTils} total={tils.length} home />
                                ) : (
                                    <IndexPage list={shownTils} total={tils.length} activeId={active?.id} onPick={pick} searching={!!q} />
                                )}
                            </div>
                            <div className="snb-side snb-side-r" ref={entryRef}>
                                {home ? (
                                    <NotesPage notes={notes} onOpen={setPopup} />
                                ) : (
                                    <EntryPage entry={active} no={activeIdx + 1} count={shownTils.length} onStep={step} />
                                )}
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

                    {/* full page: the dev notes lie on the desk around the notebook */}
                    {!home &&
                        notes.length > 0 &&
                        (stack ? (
                            <section className="desk-pile" aria-label="Dev notes">
                                <span className={`snb-kicker ${courier.className}`}>DEV NOTES · {pad2(notes.length)}</span>
                                <div className="desk-pile-notes">
                                    {notes.map((n) => (
                                        <Sticky key={n.id} note={n} rot={seeded(n.id, 3) * 10 - 5} onOpen={setPopup} />
                                    ))}
                                </div>
                            </section>
                        ) : (
                            <div className="desk-notes" aria-label="Dev notes" role="region">
                                {notes.map((n, i) =>
                                    desk.spots[i] ? (
                                        <Sticky
                                            key={n.id}
                                            note={n}
                                            rot={desk.spots[i].r}
                                            className="is-desk"
                                            style={{ left: desk.spots[i].x, top: desk.spots[i].y, animationDelay: `${0.5 + i * 0.09}s` }}
                                            onOpen={setPopup}
                                        />
                                    ) : null,
                                )}
                            </div>
                        ))}
                </>
            )}
        </div>
    );

    const overlay = popup && <NotePopup note={popup} onClose={() => setPopup(undefined)} />;

    if (home)
        return (
            <>
                {book}
                {overlay}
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
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search what I've learned…" aria-label="Search the diary" />
                    {search && (
                        <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                            <X size={14} />
                        </button>
                    )}
                </div>
                <span className={`snb-count ${courier.className}`}>
                    {pad2(shownTils.length)} / {pad2(tils.length)}
                </span>
            </div>
            {book}
            {overlay}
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

/* ---- page headings ---- */
.snb-index-head { margin-bottom: 10px; flex: none; }
.snb-index-title {
    margin: 2px 0 0;
    font-size: 44px;
    line-height: 56px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--ink);
}
.snb-index-empty { padding: 16px 0; font-size: 12px; letter-spacing: 0.18em; color: #3a7ca5; list-style: none; }

/* ---- the diary: dated lines, each with an optional tiny code block ---- */
.til-list {
    list-style: none;
    margin: 0 -10px 0 0;
    padding: 0 10px 26px 0;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: thin;
    /* fades out at the bottom of the page instead of cutting a line in half */
    -webkit-mask-image: linear-gradient(180deg, #000 calc(100% - 34px), transparent);
    mask-image: linear-gradient(180deg, #000 calc(100% - 34px), transparent);
}
.til-list.is-home { overflow: hidden; }
.dl-month {
    padding: 8px 0 4px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.24em;
    color: rgba(27, 79, 114, 0.55);
}
.dl-month:first-child { padding-top: 0; }
.til-item {
    display: flex;
    gap: 14px;
    padding: 9px 0 11px;
    border-bottom: 1.5px dashed rgba(27, 79, 114, 0.14);
}
.til-item:last-child { border-bottom: 0; }
.dl-date {
    width: 50px;
    flex: none;
    padding-top: 3px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #3a7ca5;
}
.til-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.til-text {
    margin: 0;
    font-size: 15.5px;
    line-height: 1.5;
    font-weight: 600;
    color: var(--ink);
    word-break: break-word;
}

/* ---- dev notes: the wall of sticky notes ---- */
.dn-wall {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 22px 16px;
    padding: 14px 4px 10px;
    overflow-y: auto;
    min-height: 0;
    scrollbar-width: thin;
}
.dn-wall.is-home { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 22px; }
.dn-wall .snb-postit { max-width: none; height: 132px; }
.dn-wall.is-home .snb-postit { height: 118px; }
.dn-more { margin: auto 0 0; padding-top: 10px; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; color: #3a7ca5; }
.dn-more a { color: var(--ink); text-decoration: none; border-bottom: 1.5px solid currentColor; opacity: 1 !important; }

/* the tiny code block under a TIL line */
.snb-code.is-tiny { border-radius: 8px; box-shadow: 0 8px 14px -10px rgba(13, 42, 66, 0.5); }
.snb-code.is-tiny .snb-code-bar { padding: 4px 6px 4px 12px; }
.snb-code.is-tiny .dl-code-label { font-size: 10px; }
.snb-code.is-tiny .snb-copy { height: 22px; padding: 0 9px; font-size: 11px; gap: 5px; }
.snb-code.is-tiny pre { padding: 8px 12px 10px; font-size: 11.5px; line-height: 1.6; max-height: 170px; }

/* ---- stacked (phones / small tablets) ---- */
.snb-fit.is-stack { width: 100%; max-width: 600px; }
.snb-fit.is-stack .snb-book { position: relative; left: 0; top: 0; width: 100%; height: auto; display: flex; flex-direction: column; gap: 18px; }
.snb-fit.is-stack .snb-side { position: relative; width: 100%; height: auto; scroll-margin-top: 90px; }
.snb-fit.is-stack .snb-sheet { position: relative; border-radius: 8px; box-shadow: 0 24px 36px -24px rgba(13, 42, 66, 0.5), 0 0 0 1px rgba(13, 42, 66, 0.08); --margin: 38px; }
.snb-fit.is-stack .snb-holes { display: none; }
.snb-fit.is-stack .snb-body, .snb-fit.is-stack .snb-right .snb-body { position: relative; inset: auto; padding: 26px 20px 24px 52px; }
.snb-fit.is-stack .til-list { overflow: visible; -webkit-mask-image: none; mask-image: none; padding-bottom: 0; margin-right: 0; padding-right: 0; }
.snb-fit.is-stack .snb-index-title { font-size: 34px; line-height: 44px; }
.snb-fit.is-stack .snb-title { font-size: 24px; line-height: 30px; }
.snb-fit.is-stack .dl-read { overflow: visible; margin-right: 0; padding-right: 0; }
.snb-fit.is-stack .dn-wall { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); overflow: visible; }
.snb-fit.is-stack .snb-code pre { max-height: 360px; }
.snb-fit.is-stack .snb-code.is-tiny pre { max-height: 200px; }
@media (max-width: 600px) {
    .snb-bar { flex-wrap: wrap; justify-content: center; }
    .snb-search { order: 3; width: 100%; max-width: none; }
    .dl-date { width: 44px; font-size: 11px; }
    .til-item { gap: 10px; }
    .til-text { font-size: 15px; }
}

/* ---- sticky notes ---- */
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

/* ---- full page, left: the index ---- */
.snb-index {
    list-style: none;
    margin: 0 -10px;
    padding: 0 0 24px;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: thin;
    -webkit-mask-image: linear-gradient(180deg, #000 calc(100% - 30px), transparent);
    mask-image: linear-gradient(180deg, #000 calc(100% - 30px), transparent);
}
.snb-entry {
    position: relative;
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    height: 42px;
    padding: 0 12px;
    border: 0;
    background: none;
    color: var(--ink);
    text-align: left;
    cursor: pointer;
    isolation: isolate;
}
/* a marker-pen highlight sweeps in under the open entry */
.snb-entry::before {
    content: "";
    position: absolute;
    inset: 7px 2px 5px;
    z-index: -1;
    border-radius: 6px 12px 8px 14px;
    background: rgba(58, 153, 201, 0.24);
    transform: scaleX(0) skewX(-8deg);
    transform-origin: left center;
    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.snb-entry:hover::before { transform: scaleX(1) skewX(-8deg); background: rgba(58, 153, 201, 0.12); }
.snb-entry.is-on::before { transform: scaleX(1) skewX(-8deg); background: rgba(58, 153, 201, 0.26); }
.snb-entry-no { width: 26px; flex: none; font-size: 14px; font-weight: 700; color: #3a7ca5; }
.snb-entry-title { font-size: 16.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.snb-entry.is-on .snb-entry-title { font-weight: 800; }
.snb-entry-dots {
    flex: 1;
    min-width: 18px;
    height: 2px;
    margin-top: 8px;
    background: radial-gradient(circle, rgba(27, 79, 114, 0.35) 1px, transparent 1.4px) 0 0 / 7px 2px repeat-x;
}
.snb-entry-tag { flex: none; font-size: 12px; font-weight: 700; letter-spacing: 0.14em; color: var(--navy); }

/* ---- full page, right: the whole entry ---- */
.til-kicker { margin-top: 18px; font-size: 11px; font-weight: 700; letter-spacing: 0.26em; color: #b0641a; }
.til-big {
    margin: 8px 0 0;
    font-size: 28px;
    line-height: 1.32;
    font-weight: 800;
    letter-spacing: -0.015em;
    color: var(--ink);
    word-break: break-word;
    text-wrap: pretty;
}
.til-big .dl-inline { font-size: 0.78em; padding: 2px 8px; }
.til-nav {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
    padding-top: 14px;
    border-top: 2px dashed rgba(27, 79, 114, 0.18);
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.18em;
    color: #3a7ca5;
}
.til-nav button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 12px;
    border: 1.5px solid rgba(27, 79, 114, 0.25);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.7);
    color: var(--ink);
    font: inherit;
    letter-spacing: inherit;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}
.til-nav button:hover { background: var(--ink); border-color: var(--ink); color: #e9f4fa; }
.snb-right .dl-read { flex: 0 1 auto; margin-top: 18px; }

.snb-fit.is-stack .snb-index { overflow: visible; -webkit-mask-image: none; mask-image: none; padding-bottom: 0; }
.snb-fit.is-stack .snb-entry { height: auto; min-height: 44px; padding: 9px 10px; align-items: flex-start; gap: 10px; }
.snb-fit.is-stack .snb-entry::before { inset: 4px 2px; }
.snb-fit.is-stack .snb-entry-title { flex: 1; white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; font-size: 15px; line-height: 1.35; }
.snb-fit.is-stack .snb-entry-dots { display: none; }
.snb-fit.is-stack .snb-entry-no, .snb-fit.is-stack .snb-entry-tag { padding-top: 2px; }
.snb-fit.is-stack .til-big { font-size: 23px; }
.snb-fit.is-stack .til-nav { margin-top: 20px; }

/* ---- dev notes on the desk ---- */
.desk-notes { position: absolute; inset: 0; pointer-events: none; z-index: 30; }
.snb-postit.is-desk {
    position: absolute;
    width: ${NOTE}px;
    max-width: none;
    height: ${NOTE}px;
    pointer-events: auto;
    padding: 18px 14px 12px;
    animation: desk-drop 0.6s cubic-bezier(0.22, 1.3, 0.36, 1) both;
}
.snb-postit.is-desk .snb-postit-title { font-size: 14.5px; -webkit-line-clamp: 4; }
@keyframes desk-drop {
    from { opacity: 0; translate: 0 -18px; scale: 1.08; }
    to { opacity: 1; translate: 0 0; scale: 1; }
}
.snb-postit-type { display: flex; align-items: center; gap: 6px; }
.snb-postit-lock { margin-left: auto; opacity: 0.75; }
.snb-postit.is-private { cursor: not-allowed; }
.snb-postit.is-private .snb-postit-title { opacity: 0.9; }

/* a private note, tapped: a padlock stamps on and fades away */
.np-lock {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: inherit;
    background: color-mix(in srgb, var(--pc) 30%, rgba(255, 253, 246, 0.88));
    backdrop-filter: blur(2px);
    animation: np-lock 1.4s ease both;
    pointer-events: none;
}
.np-lock-badge {
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    background: #0d2a42;
    color: #e9f4fa;
    box-shadow: 0 8px 16px -8px rgba(13, 42, 66, 0.6);
    animation: np-lock-pop 0.5s cubic-bezier(0.22, 1.6, 0.36, 1) both;
}
.np-lock-text { font-size: 10.5px; font-weight: 700; letter-spacing: 0.2em; color: #0d2a42; }
@keyframes np-lock { 0% { opacity: 0; } 12%, 72% { opacity: 1; } 100% { opacity: 0; } }
@keyframes np-lock-pop { from { transform: scale(0.4) rotate(-20deg); } to { transform: none; } }

/* phones: the notes in a loose pile under the pages */
.desk-pile { width: 100%; max-width: 600px; margin-top: 28px; }
.desk-pile-notes { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 24px 16px; margin-top: 16px; padding: 0 4px; }
.desk-pile-notes .snb-postit { max-width: none; height: 132px; }

/* ---- a public note, opened: a big sticky note ---- */
.np-overlay {
    position: fixed;
    inset: 0;
    z-index: 400;
    display: grid;
    place-items: center;
    padding: 24px;
    background: rgba(13, 42, 66, 0.32);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    animation: np-fade 0.3s ease both;
}
@keyframes np-fade { from { opacity: 0; } to { opacity: 1; } }
.np-card {
    --pc: #3a99c9;
    position: relative;
    width: min(600px, 100%);
    max-height: min(78vh, 760px);
    display: flex;
    flex-direction: column;
    padding: 34px 32px 22px;
    border-radius: 3px 3px 22px 3px;
    background: color-mix(in srgb, var(--pc) 20%, #fffdf6);
    box-shadow: 0 40px 70px -30px rgba(13, 42, 66, 0.65), inset 0 -16px 22px -18px rgba(13, 42, 66, 0.28);
    color: #0d2a42;
    transform-origin: 50% 0;
    animation: np-emerge 0.55s cubic-bezier(0.22, 1.25, 0.36, 1) both;
}
@keyframes np-emerge {
    from { opacity: 0; transform: translateY(34px) rotate(-5deg) scale(0.7); }
    to { opacity: 1; transform: rotate(-0.6deg); }
}
.np-tape { top: -11px; width: 90px; height: 22px; margin-left: -45px; }
.np-close {
    position: absolute;
    top: 14px;
    right: 14px;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border: 0;
    border-radius: 50%;
    background: rgba(13, 42, 66, 0.08);
    color: #0d2a42;
    cursor: pointer;
    transition: background 0.2s ease;
}
.np-close:hover { background: rgba(13, 42, 66, 0.16); }
.np-meta {
    display: flex;
    gap: 18px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.2em;
    color: color-mix(in srgb, var(--pc) 70%, #0d2a42);
}
.np-title { margin: 10px 44px 0 0; font-size: 28px; line-height: 1.2; font-weight: 800; letter-spacing: -0.02em; color: #0d2a42; }
.np-body {
    flex: 1 1 auto;
    min-height: 0;
    margin: 16px -10px 0 0;
    padding-right: 10px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
    scrollbar-width: thin;
}
.np-body .dl-text p { color: #22394d; }
.np-body .dl-inline { background: rgba(13, 42, 66, 0.08); color: #0d2a42; }
.np-actions { flex: none; padding-top: 16px; }
.np-card .dl-btn { --ink: #0d2a42; border-color: #0d2a42; color: #0d2a42; }
.np-card .dl-btn:hover { background: #0d2a42; color: #fffdf6; }
@media (max-width: 600px) {
    .np-card { padding: 30px 20px 18px; }
    .np-title { font-size: 23px; }
}
@media (prefers-reduced-motion: reduce) {
    .np-card, .np-overlay, .snb-postit.is-desk, .np-lock-badge { animation: none; }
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
:root.dark .dn-more,
:root.dark .snb-index-empty,
:root.dark .snb-entry-meta { color: #8fbbd8; }
:root.dark .dl-month { color: rgba(143, 187, 216, 0.6); }
:root.dark .til-item { border-color: rgba(143, 187, 216, 0.14); }
:root.dark .snb-sheet {
    background-image:
        linear-gradient(90deg, transparent 0, transparent var(--margin), rgba(143, 187, 216, 0.28) var(--margin), rgba(143, 187, 216, 0.28) calc(var(--margin) + 1px), transparent calc(var(--margin) + 1px)),
        repeating-linear-gradient(180deg, transparent 0 calc(var(--rule) - 1px), rgba(143, 187, 216, 0.09) calc(var(--rule) - 1px) var(--rule)),
        linear-gradient(180deg, #171d22 0%, #11161a 100%);
}
:root.dark .snb-left { box-shadow: inset -22px 0 26px -22px rgba(0, 0, 0, 0.85); }
:root.dark .snb-right { box-shadow: inset 22px 0 26px -22px rgba(0, 0, 0, 0.85); }
:root.dark .snb-holes { background: radial-gradient(circle, #050709 0 3px, transparent 3.5px) 0 0 / 8px 22.6px repeat-y; }
:root.dark .dl-text p { color: #b9c7d2; }
:root.dark .dl-inline { background: rgba(143, 187, 216, 0.14); }
:root.dark .dl-btn:hover { color: #0d2a42; }
:root.dark .snb-fit.is-stack .snb-sheet { box-shadow: 0 24px 36px -24px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(255, 255, 255, 0.07); }
:root.dark .snb-code { box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 14px 22px -14px rgba(0, 0, 0, 0.9); }
:root.dark .snb-entry-dots { background: radial-gradient(circle, rgba(143, 187, 216, 0.35) 1px, transparent 1.4px) 0 0 / 7px 2px repeat-x; }
:root.dark .snb-entry-no,
:root.dark .til-nav { color: #8fbbd8; }
:root.dark .til-kicker { color: #f0b46e; }
:root.dark .til-nav { border-color: rgba(255, 255, 255, 0.12); }
:root.dark .til-nav button { border-color: rgba(143, 187, 216, 0.35); background: rgba(143, 187, 216, 0.08); }
:root.dark .til-nav button:hover { background: var(--ink); color: #0d2a42; }
:root.dark .np-overlay { background: rgba(0, 0, 0, 0.55); }
:root.dark .np-card { box-shadow: 0 40px 70px -30px rgba(0, 0, 0, 0.9), inset 0 -16px 22px -18px rgba(13, 42, 66, 0.28); }
:root.dark .snb-postit.is-desk { box-shadow: 0 14px 22px -12px rgba(0, 0, 0, 0.8), inset 0 -10px 14px -12px rgba(13, 42, 66, 0.25); }
:root.dark .np-body .dl-text p { color: #22394d; }
:root.dark .np-body .dl-inline { background: rgba(13, 42, 66, 0.08); color: #0d2a42; }
:root.dark .np-card .dl-btn:hover { color: #fffdf6; }
`;
