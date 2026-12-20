"use client";

import { useEffect, useState } from "react";
import { Monitor, Smartphone, Radio } from "lucide-react";
import { useLivePresence, visitorsOnly, whereLabel } from "@/lib/livePresence";

function ago(since: number, now: number) {
    const s = Math.max(0, Math.round((now - since) / 1000));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** Admin dashboard: who is on the public site right now (live, nothing stored). */
export default function LiveVisitorsPanel() {
    const { connected, people, me } = useLivePresence();
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 5000);
        return () => clearInterval(t);
    }, []);

    // other people only (your own browser shows as the owner while you're here)
    const visitors = visitorsOnly(people).filter((p) => p.key !== me).sort((a, b) => a.since - b.since);

    return (
        <section className="lv" aria-label="Live visitors">
            <div className="lv-head">
                <div className="lv-title">
                    <Radio size={18} />
                    <h2>Live on your site</h2>
                </div>
                <span className={`lv-count ${visitors.length ? "is-on" : ""}`}>
                    <span className="lv-dot" />
                    {!connected ? "CONNECTING…" : `${visitors.length} ${visitors.length === 1 ? "VISITOR" : "VISITORS"} NOW`}
                </span>
            </div>

            {connected && visitors.length === 0 && <p className="lv-empty">Nobody&apos;s on the site right now. Visitors appear here the moment they open it.</p>}

            {visitors.length > 0 && (
                <ul className="lv-list">
                    {visitors.map((v, i) => (
                        <li key={v.key} className="lv-row">
                            <span className="lv-no">N°{String(i + 1).padStart(2, "0")}</span>
                            <span className="lv-dev" title={v.device === "mobile" ? "Phone" : "Desktop"}>
                                {v.device === "mobile" ? <Smartphone size={16} /> : <Monitor size={16} />}
                            </span>
                            <span className="lv-where">{whereLabel(v)}</span>
                            <span className="lv-place">{v.place}</span>
                            <span className="lv-time">{ago(v.since, now)}</span>
                        </li>
                    ))}
                </ul>
            )}

            <style jsx>{`
                .lv {
                    position: relative;
                    z-index: 1;
                    margin: 0 0 2.25rem;
                    padding: 22px 26px;
                    border-radius: 8px 20px 14px 8px;
                    background: var(--sk-paper, #fbfcfd);
                    border: 1px solid var(--sk-line, rgba(13, 42, 66, 0.1));
                    box-shadow: var(--sk-shadow, 0 16px 30px -18px rgba(13, 42, 66, 0.42));
                    color: var(--sk-ink, #0d2a42);
                }
                .lv-head {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    flex-wrap: wrap;
                }
                .lv-title {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    color: var(--sk-blue, #3a7ca5);
                }
                .lv-title h2 {
                    margin: 0;
                    font-size: 1.15rem !important;
                    font-weight: 800;
                    letter-spacing: -0.02em;
                    color: var(--sk-ink, #0d2a42);
                }
                .lv-count {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 5px 12px;
                    border-radius: 999px;
                    border: 1px solid var(--sk-rule, rgba(13, 42, 66, 0.16));
                    font-family: var(--sk-kicker, "Courier New", monospace);
                    font-size: 11.5px;
                    font-weight: 700;
                    letter-spacing: 0.1em;
                    color: var(--sk-mute, #5b7184);
                }
                .lv-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: currentColor;
                    opacity: 0.5;
                }
                .lv-count.is-on {
                    color: #2f8f5b;
                    border-color: rgba(47, 143, 91, 0.35);
                }
                .lv-count.is-on .lv-dot {
                    opacity: 1;
                    box-shadow: 0 0 0 3px rgba(47, 143, 91, 0.2);
                }
                .lv-empty {
                    margin: 14px 0 0;
                    font-size: 0.92rem;
                    color: var(--sk-mute, #5b7184);
                }
                .lv-list {
                    list-style: none;
                    margin: 16px 0 0;
                    padding: 0;
                    display: flex;
                    flex-direction: column;
                }
                .lv-row {
                    display: grid;
                    grid-template-columns: 48px 28px minmax(0, 1fr) minmax(0, 1fr) 64px;
                    align-items: center;
                    gap: 10px;
                    padding: 11px 4px;
                    border-top: 1px dashed var(--sk-rule, rgba(13, 42, 66, 0.16));
                    font-size: 0.95rem;
                }
                .lv-no,
                .lv-place,
                .lv-time {
                    font-family: var(--sk-kicker, "Courier New", monospace);
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 0.06em;
                }
                .lv-no {
                    color: var(--sk-blue, #3a7ca5);
                }
                .lv-dev {
                    display: grid;
                    place-items: center;
                    color: var(--sk-ink-2, #1b4f72);
                }
                .lv-where {
                    font-weight: 700;
                }
                .lv-place,
                .lv-time {
                    color: var(--sk-mute, #5b7184);
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }
                .lv-time {
                    text-align: right;
                }
                @media (max-width: 640px) {
                    .lv {
                        padding: 18px 16px;
                    }
                    .lv-row {
                        grid-template-columns: 40px 24px minmax(0, 1fr) 52px;
                    }
                    .lv-place {
                        display: none;
                    }
                }
            `}</style>
        </section>
    );
}
