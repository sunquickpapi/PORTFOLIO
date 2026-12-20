"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { placeFromTimezone, visitorId } from "@/lib/livePresence";

/* Live cursors: other visitors' mouse pointers, shown as small labelled arrows.
   - Sent over Supabase Realtime Broadcast (nothing is stored).
   - Positions are relative to the section under the pointer (#home, #projects, ...),
     so a cursor lands on the same thing whatever the other person's screen size.
   - Desktop only (fine pointer). Each browser sends at most ~10 updates a second,
     only while the mouse moves; receivers glide between updates. */

const SECTIONS = ["home", "projects", "snippets", "testimonials", "blog-latest", "contact", "site-footer"];
const SEND_EVERY_MS = 100;
const IDLE_HIDE_MS = 5000;
const MAX_SHOWN = 8;
const COLORS = ["#3a7ca5", "#1b4f72", "#2f8f5b", "#c8762b", "#8e5bb5", "#c0392b", "#2b8a8a", "#b0892b"];

type CursorMsg = { id: string; s: string; x: number; y: number; c: string; t?: "leave" };
type Remote = { id: string; s: string; x: number; y: number; c: string; seen: number };

function hash(str: string) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return Math.abs(h);
}

export default function LiveCursors() {
    const [enabled, setEnabled] = useState(false);
    const [remotes, setRemotes] = useState<Remote[]>([]);
    const remotesRef = useRef<Map<string, Remote>>(new Map());
    const nodes = useRef<Map<string, HTMLDivElement>>(new Map());
    const drawn = useRef<Map<string, { x: number; y: number }>>(new Map());

    // desktop with a real mouse only
    useEffect(() => {
        const mq = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 900px)");
        const apply = () => setEnabled(mq.matches);
        apply();
        mq.addEventListener("change", apply);
        return () => mq.removeEventListener("change", apply);
    }, []);

    useEffect(() => {
        if (!enabled) return;
        const me = visitorId();
        const myLabel = placeFromTimezone();
        let channel: RealtimeChannel | null = null;
        let client: { removeChannel: (c: RealtimeChannel) => unknown } | null = null;
        let cancelled = false;
        let ready = false;
        let lastSent = 0;
        let pending: CursorMsg | null = null;
        let timer: ReturnType<typeof setTimeout> | null = null;

        const publish = () => {
            if (!pending || !channel || !ready) return;
            channel.send({ type: "broadcast", event: "cursor", payload: pending });
            lastSent = Date.now();
            pending = null;
        };
        const queue = (msg: CursorMsg) => {
            pending = msg;
            const wait = SEND_EVERY_MS - (Date.now() - lastSent);
            if (wait <= 0) publish();
            else if (!timer)
                timer = setTimeout(() => {
                    timer = null;
                    publish();
                }, wait);
        };

        const onMove = (e: PointerEvent) => {
            if (document.hidden) return;
            const el = (e.target as Element | null)?.closest?.(SECTIONS.map((s) => `#${s}`).join(","));
            if (!el) return;
            const r = el.getBoundingClientRect();
            if (r.width < 1 || r.height < 1) return;
            queue({
                id: me,
                s: el.id,
                x: +((e.clientX - r.left) / r.width).toFixed(4),
                y: +((e.clientY - r.top) / r.height).toFixed(4),
                c: myLabel,
            });
        };
        const onLeave = () => {
            if (channel && ready) channel.send({ type: "broadcast", event: "cursor", payload: { id: me, t: "leave", s: "", x: 0, y: 0, c: "" } });
        };
        const onDocLeave = (e: MouseEvent) => {
            if (!e.relatedTarget) onLeave();
        };

        import("@/lib/supabase")
            .then(({ supabase }) => {
                if (cancelled) return;
                client = supabase;
                const ch = supabase.channel("site-cursors", { config: { broadcast: { self: false } } });
                channel = ch;
                ch.on("broadcast", { event: "cursor" }, ({ payload }) => {
                    const m = payload as CursorMsg;
                    if (!m || !m.id || m.id === me) return;
                    const map = remotesRef.current;
                    if (m.t === "leave") map.delete(m.id);
                    else map.set(m.id, { id: m.id, s: m.s, x: m.x, y: m.y, c: m.c, seen: Date.now() });
                    setRemotes(Array.from(map.values()).slice(-MAX_SHOWN));
                }).subscribe((status) => {
                    ready = status === "SUBSCRIBED";
                });
            })
            .catch(() => {
                /* Supabase not configured: no cursors */
            });

        window.addEventListener("pointermove", onMove, { passive: true });
        document.addEventListener("mouseout", onDocLeave);
        window.addEventListener("pagehide", onLeave);
        const onVis = () => document.hidden && onLeave();
        document.addEventListener("visibilitychange", onVis);

        // forget cursors that went quiet
        const sweep = setInterval(() => {
            const map = remotesRef.current;
            let changed = false;
            const now = Date.now();
            map.forEach((r, k) => {
                if (now - r.seen > IDLE_HIDE_MS) {
                    map.delete(k);
                    changed = true;
                }
            });
            if (changed) setRemotes(Array.from(map.values()).slice(-MAX_SHOWN));
        }, 1000);

        return () => {
            cancelled = true;
            onLeave();
            if (timer) clearTimeout(timer);
            clearInterval(sweep);
            window.removeEventListener("pointermove", onMove);
            document.removeEventListener("mouseout", onDocLeave);
            window.removeEventListener("pagehide", onLeave);
            document.removeEventListener("visibilitychange", onVis);
            if (channel && client) client.removeChannel(channel);
            remotesRef.current.clear();
            setRemotes([]);
        };
    }, [enabled]);

    // place every cursor each frame: map section-relative spots to this screen, and glide there
    useEffect(() => {
        if (!enabled) return;
        let raf = 0;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const tick = () => {
            remotesRef.current.forEach((r) => {
                const node = nodes.current.get(r.id);
                const sec = document.getElementById(r.s);
                if (!node || !sec) return;
                const b = sec.getBoundingClientRect();
                const tx = b.left + r.x * b.width;
                const ty = b.top + r.y * b.height;
                const d = drawn.current.get(r.id) || { x: tx, y: ty };
                const k = reduce ? 1 : 0.22;
                d.x += (tx - d.x) * k;
                d.y += (ty - d.y) * k;
                drawn.current.set(r.id, d);
                const off = d.y < -40 || d.y > window.innerHeight + 40;
                node.style.transform = `translate3d(${d.x}px, ${d.y}px, 0)`;
                node.style.opacity = off ? "0" : "1";
            });
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [enabled]);

    if (!enabled || remotes.length === 0) return null;

    return (
        <div className="lc-layer" aria-hidden="true">
            {remotes.map((r) => {
                const col = COLORS[hash(r.id) % COLORS.length];
                return (
                    <div
                        key={r.id}
                        className="lc-cursor"
                        ref={(el) => {
                            if (el) nodes.current.set(r.id, el);
                            else {
                                nodes.current.delete(r.id);
                                drawn.current.delete(r.id);
                            }
                        }}
                        style={{ ["--lc" as string]: col }}
                    >
                        <svg width="18" height="20" viewBox="0 0 18 20" className="lc-arrow">
                            <path d="M1.5 1.5 L1.5 16 L5.6 12.3 L8.4 18.4 L11 17.2 L8.3 11.2 L14 11 Z" />
                        </svg>
                        <span className="lc-tag">{r.c}</span>
                    </div>
                );
            })}
            <style jsx>{`
                .lc-layer {
                    position: fixed;
                    inset: 0;
                    pointer-events: none;
                    z-index: 990;
                    overflow: hidden;
                }
                .lc-cursor {
                    position: absolute;
                    left: 0;
                    top: 0;
                    opacity: 0;
                    transition: opacity 0.3s ease;
                    will-change: transform;
                }
                .lc-arrow {
                    display: block;
                    filter: drop-shadow(0 2px 3px rgba(13, 42, 66, 0.35));
                }
                .lc-arrow path {
                    fill: var(--lc);
                    stroke: #fff;
                    stroke-width: 1.4;
                    stroke-linejoin: round;
                }
                .lc-tag {
                    position: absolute;
                    left: 14px;
                    top: 16px;
                    padding: 3px 8px 4px;
                    border-radius: 3px 8px 8px 8px;
                    background: var(--lc);
                    color: #fff;
                    font-family: "Courier New", ui-monospace, monospace;
                    font-size: 11px;
                    font-weight: 700;
                    letter-spacing: 0.04em;
                    white-space: nowrap;
                    box-shadow: 2px 2px 0 rgba(13, 42, 66, 0.18);
                }
            `}</style>
        </div>
    );
}
