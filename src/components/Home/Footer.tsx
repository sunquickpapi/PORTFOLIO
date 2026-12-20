"use client";

import { useEffect, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import Link from "next/link";
import { Courier_Prime } from "next/font/google";
import { Mail, ChevronUp, FileText, Github, Linkedin, Instagram, ArrowUpRight } from "lucide-react";

const courier = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], display: "swap", variable: "--font-courier" });

/* The site's last "file": a paper slip that closes the index after the postcard (N°06). */
/** How many people have the site open right now, via Supabase Realtime Presence.
 *  Each browser joins one shared channel and leaves when its tab closes; nothing is stored.
 *  null until connected (the chip stays hidden if Realtime can't be reached). */
function useOnlineCount() {
    const [online, setOnline] = useState<number | null>(null);

    useEffect(() => {
        let channel: RealtimeChannel | null = null;
        let cancelled = false;
        let client: { removeChannel: (c: RealtimeChannel) => unknown } | null = null;

        // one id per browser, so several tabs from the same person count once
        let id = "";
        try {
            id = localStorage.getItem("fvl-visitor-id") || "";
            if (!id) {
                id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
                localStorage.setItem("fvl-visitor-id", id);
            }
        } catch {
            id = Math.random().toString(36).slice(2);
        }

        // loaded on demand so the Supabase client stays out of the page's first download
        import("@/lib/supabase")
            .then(({ supabase }) => {
                if (cancelled) return;
                client = supabase;
                const ch = supabase.channel("site-presence", { config: { presence: { key: id } } });
                channel = ch;
                ch.on("presence", { event: "sync" }, () => {
                    setOnline(Math.max(1, Object.keys(ch.presenceState()).length));
                }).subscribe((status) => {
                    if (status === "SUBSCRIBED") ch.track({ since: Date.now() });
                    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setOnline(null);
                });
            })
            .catch(() => setOnline(null)); // Supabase not configured: just hide the chip

        return () => {
            cancelled = true;
            if (channel && client) client.removeChannel(channel);
        };
    }, []);

    return online;
}

export default function Footer() {
    const [profile, setProfile] = useState<any>(null);
    const online = useOnlineCount();

    useEffect(() => {
        fetch("/api/profile")
            .then(res => {
                if (!res.ok) throw new Error(`API error: ${res.status}`);
                return res.json();
            })
            .then(data => {
                if (data && !data.error) setProfile(data);
            })
            .catch(err => console.error("Error fetching profile:", err));
    }, []);

    if (!profile) return null;

    const year = new Date().getFullYear();
    const nav = [
        { href: "/", label: "Home" },
        { href: "/about", label: "About Me" },
        { href: "/projects", label: "Projects" },
        { href: "/blog", label: "Blog" },
    ];

    return (
        <footer className={`ft ${courier.variable}`}>
            <div className="ft-wrap">
                <div className="ft-file">
                    <span className="ft-page" aria-hidden="true" />
                    <div className="ft-slip">
                        <div className="ft-inner">
                        <div className="ft-top">
                            <span className="ft-k">FILE:: N°07 · COLOPHON</span>
                            <span className="ft-k ft-k-mute">© {year} NAUFAL NIZAM · ALL RIGHTS RESERVED</span>
                        </div>

                        <div className="ft-grid">
                            {/* Brand */}
                            <div className="ft-brand">
                                <div className="ft-mark">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img loading="lazy" decoding="async" src="/assets/NameLogo.png" alt="FVL" className="ft-logo ft-logo-light" />
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img loading="lazy" decoding="async" src="/assets/NameLogo-dark.png" alt="" aria-hidden="true" className="ft-logo ft-logo-dark" />
                                    <div className="ft-name">
                                        <strong>Naufal Nizam</strong>
                                        <span className="ft-k">PORTFOLIO 2.0</span>
                                    </div>
                                </div>
                                <p className="ft-bio">
                                    {profile.role_description || "Intelligent System Engineer passionate about creating innovative solutions through data and code."}
                                </p>
                                <div className="ft-stats">
                                    <div className="ft-stat">
                                        <span className="ft-stat-v">{profile.experience_years || "4"}+</span>
                                        <span className="ft-k">YEARS CODING</span>
                                    </div>
                                    <div className="ft-stat">
                                        <span className="ft-stat-v">{profile.projects_count || "6"}+</span>
                                        <span className="ft-k">PROJECTS BUILT</span>
                                    </div>
                                </div>
                            </div>

                            {/* Navigation */}
                            <nav className="ft-col" aria-label="Footer">
                                <h4 className="ft-k">INDEX:: NAVIGATION</h4>
                                <ul>
                                    {nav.map((n, i) => (
                                        <li key={n.href}>
                                            <Link href={n.href} className="ft-link">
                                                <span className="ft-no">N°{String(i + 1).padStart(2, "0")}</span>
                                                {n.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </nav>

                            {/* Resources */}
                            <div className="ft-col">
                                <h4 className="ft-k">INDEX:: RESOURCES</h4>
                                <ul>
                                    <li>
                                        <a href={profile.resume_url || "/assets/MY RESUME.pdf"} target="_blank" className="ft-link">
                                            <FileText size={15} className="ft-ic" /> My Resume
                                            <ArrowUpRight size={14} className="ft-out" />
                                        </a>
                                    </li>
                                    <li>
                                        <a href={`mailto:${profile.email || "naufalnizam25@gmail.com"}`} className="ft-link">
                                            <Mail size={15} className="ft-ic" /> Contact Me
                                        </a>
                                    </li>
                                </ul>
                            </div>

                            {/* Connect */}
                            <div className="ft-col">
                                <h4 className="ft-k">INDEX:: CONNECT</h4>
                                <ul>
                                    <li>
                                        <a href={profile.linkedin_url || "https://www.linkedin.com/in/muhammad-naufal-bin-mohd-nizam-0603b2279"} target="_blank" className="ft-link">
                                            <Linkedin size={15} className="ft-ic" /> LinkedIn
                                            <ArrowUpRight size={14} className="ft-out" />
                                        </a>
                                    </li>
                                    <li>
                                        <a href={profile.github_url || "https://github.com/sunquickpapi"} target="_blank" className="ft-link">
                                            <Github size={15} className="ft-ic" /> GitHub
                                            <ArrowUpRight size={14} className="ft-out" />
                                        </a>
                                    </li>
                                    {profile.instagram_url && (
                                        <li>
                                            <a href={profile.instagram_url} target="_blank" className="ft-link">
                                                <Instagram size={15} className="ft-ic" /> Instagram
                                                <ArrowUpRight size={14} className="ft-out" />
                                            </a>
                                        </li>
                                    )}
                                </ul>
                            </div>
                        </div>

                        <div className="ft-bottom">
                            <div className="ft-meta">
                                {online !== null && (
                                    <span className="ft-chip ft-live" aria-live="polite">
                                        <span className="ft-dot" />
                                        {online} {online === 1 ? "visitor" : "visitors"} online
                                    </span>
                                )}
                                {["Next.js", "React", "TypeScript", "Supabase"].map(tech => (
                                    <span key={tech} className="ft-chip">{tech}</span>
                                ))}
                                <Link href="/admin" className="ft-chip ft-admin">Admin Access</Link>
                            </div>
                            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="ft-top-btn">
                                    <ChevronUp size={16} /> Back to Top
                                </button>
                        </div>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .ft {
                    --ink: #0d2a42;
                    --blue: #3a7ca5;
                    --mute: #5b7184;
                    --rule: rgba(13, 42, 66, 0.16);
                    --line: rgba(13, 42, 66, 0.08);
                    --paper: linear-gradient(160deg, #fdfefe 0%, #f3f7f9 60%, #e9f0f4 100%);
                    --page: linear-gradient(100deg, #e9eff3, #d9e2e8);
                    --cap: #dbe7ef;
                    --chip: #fbfcfd;
                    --btn: #0d2a42;
                    --btn-fg: #f2f6f9;
                    --drop: #a9cbe1;
                    --kicker: var(--font-courier), "Courier New", ui-monospace, monospace;
                    position: relative;
                    z-index: 1;
                    width: 100%;
                    padding: 40px 0 0;
                    background: transparent;
                }
                :global(.dark) .ft {
                    --ink: #e9eef2;
                    --blue: #8fbbd8;
                    --mute: #8d9eab;
                    --rule: rgba(255, 255, 255, 0.14);
                    --line: rgba(255, 255, 255, 0.08);
                    --paper: linear-gradient(160deg, #171c21 0%, #12171b 60%, #0f1316 100%);
                    --page: linear-gradient(100deg, #1a2026, #11161a);
                    --cap: #050709;
                    --chip: #14191d;
                    --btn: #e9eef2;
                    --btn-fg: #0d2a42;
                    --drop: #2b5675;
                }
                /* full width, running to the bottom of the page; the content inside stays 1200px */
                .ft-wrap {
                    width: 100%;
                }
                .ft-inner {
                    position: relative;
                    max-width: 1200px;
                    margin: 0 auto;
                }
                .ft-file {
                    position: relative;
                }
                /* a second sheet peeking out behind, like the site's file slips */
                /* a second sheet peeking out above the top edge */
                .ft-page {
                    position: absolute;
                    top: -10px;
                    left: 4%;
                    right: 2%;
                    height: 60px;
                    border-radius: 22px 28px 0 0;
                    background: var(--page);
                    box-shadow: 0 -6px 18px -10px rgba(13, 42, 66, 0.35);
                    transform: rotate(-0.35deg);
                }
                .ft-slip {
                    position: relative;
                    padding: 30px 48px 34px;
                    border-radius: 26px 26px 0 0;
                    background: var(--paper);
                    box-shadow: 0 1px 0 rgba(255, 255, 255, 0.9) inset, 0 0 0 1px var(--line), 0 -18px 40px -26px rgba(13, 42, 66, 0.45);
                }
                :global(.dark) .ft-slip {
                    box-shadow: 0 0 0 1px var(--line), 0 -18px 40px -22px rgba(0, 0, 0, 0.9);
                }
                .ft-k {
                    font-family: var(--kicker);
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 0.12em;
                    color: var(--blue);
                    margin: 0;
                }
                .ft-k-mute {
                    color: var(--mute);
                }
                .ft-top {
                    display: flex;
                    justify-content: space-between;
                    gap: 12px;
                    padding-bottom: 18px;
                    border-bottom: 1px dashed var(--rule);
                }
                .ft-grid {
                    display: grid;
                    grid-template-columns: 1.5fr 1fr 1fr 1fr;
                    gap: 40px;
                    padding: 30px 0 32px;
                }
                .ft-mark {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                }
                .ft-logo {
                    width: 70px;
                    height: auto;
                    flex: none;
                }
                .ft-logo-dark {
                    display: none;
                }
                :global(.dark) .ft-logo-light {
                    display: none;
                }
                :global(.dark) .ft-logo-dark {
                    display: block;
                }
                .ft-name {
                    display: flex;
                    flex-direction: column;
                    gap: 3px;
                    padding-left: 14px;
                    border-left: 1px dashed var(--rule);
                }
                .ft-name strong {
                    font-size: 20px;
                    font-weight: 800;
                    letter-spacing: -0.03em;
                    color: var(--ink);
                }
                .ft-bio {
                    margin: 18px 0 20px;
                    max-width: 36ch;
                    font-size: 15px;
                    line-height: 1.6;
                    color: var(--mute);
                }
                .ft-stats {
                    display: flex;
                    gap: 12px;
                }
                .ft-stat {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                    min-width: 118px;
                    padding: 12px 16px 14px;
                    border-radius: 12px;
                    background: var(--chip);
                    border: 1px solid var(--rule);
                    box-shadow: 0 -3px 0 var(--cap) inset, 0 6px 14px -10px rgba(13, 42, 66, 0.45);
                }
                .ft-stat-v {
                    font-size: 26px;
                    font-weight: 800;
                    letter-spacing: -0.03em;
                    line-height: 1;
                    color: var(--ink);
                }
                .ft-stat .ft-k {
                    font-size: 11px;
                    color: var(--mute);
                }
                .ft-col h4 {
                    margin: 0 0 18px;
                    font-family: var(--kicker) !important; /* a site-wide heading font rule would win otherwise */
                    font-size: 12px;
                    letter-spacing: 0.12em;
                    text-transform: none;
                }
                .ft-col ul {
                    list-style: none;
                    margin: 0;
                    padding: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .ft :global(.ft-link) {
                    display: inline-flex;
                    align-items: center;
                    gap: 10px;
                    font-size: 16px;
                    font-weight: 600;
                    color: var(--ink);
                    text-decoration: none;
                    transition: color 0.2s ease, transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
                }
                .ft :global(.ft-link:hover) {
                    color: var(--blue);
                    transform: translateX(3px);
                }
                .ft :global(.ft-link:focus-visible) {
                    outline: 2px dashed var(--blue);
                    outline-offset: 4px;
                    border-radius: 4px;
                }
                .ft :global(.ft-no) {
                    font-family: var(--kicker);
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 0.06em;
                    color: var(--blue);
                    min-width: 30px;
                }
                .ft :global(.ft-ic) {
                    color: var(--blue);
                    flex: none;
                }
                .ft :global(.ft-out) {
                    color: var(--mute);
                    opacity: 0;
                    transform: translate(-4px, 2px);
                    transition: opacity 0.2s ease, transform 0.25s ease;
                }
                .ft :global(.ft-link:hover .ft-out) {
                    opacity: 1;
                    transform: none;
                }
                .ft-bottom {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 16px;
                    padding-top: 20px;
                    border-top: 1px dashed var(--rule);
                }
                .ft-meta {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 8px;
                }
                .ft :global(.ft-chip) {
                    display: inline-flex;
                    align-items: center;
                    gap: 7px;
                    height: 32px;
                    padding: 0 12px;
                    border-radius: 999px;
                    border: 1px solid var(--rule);
                    background: transparent;
                    font-family: var(--kicker);
                    font-size: 11.5px;
                    font-weight: 700;
                    letter-spacing: 0.06em;
                    color: var(--mute);
                    text-decoration: none;
                    white-space: nowrap;
                }
                .ft :global(.ft-chip.ft-live) {
                    color: #2f8f5b;
                    border-color: rgba(47, 143, 91, 0.35);
                }
                :global(.dark) .ft :global(.ft-chip.ft-live) {
                    color: #7fd3a3;
                    border-color: rgba(127, 211, 163, 0.3);
                }
                .ft-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: currentColor;
                    box-shadow: 0 0 0 3px rgba(47, 143, 91, 0.18);
                    animation: ft-pulse 2.4s ease-in-out infinite;
                }
                @keyframes ft-pulse {
                    50% {
                        box-shadow: 0 0 0 5px rgba(47, 143, 91, 0.06);
                    }
                }
                .ft :global(.ft-admin) {
                    color: var(--ink);
                    transition: background 0.2s ease, color 0.2s ease;
                }
                .ft :global(.ft-admin:hover) {
                    background: var(--btn);
                    border-color: var(--btn);
                    color: var(--btn-fg);
                }
                .ft-top-btn {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    height: 38px;
                    margin-left: 6px;
                    padding: 0 16px;
                    border: 1px solid var(--btn);
                    border-radius: 10px;
                    background: var(--btn);
                    color: var(--btn-fg);
                    font: inherit;
                    font-size: 14px;
                    font-weight: 700;
                    cursor: pointer;
                    box-shadow: 3px 3px 0 var(--drop);
                    transition: transform 0.18s ease, box-shadow 0.18s ease;
                }
                .ft-top-btn:hover {
                    transform: translate(-1px, -1px);
                    box-shadow: 4px 4px 0 var(--drop);
                }
                .ft-top-btn:active {
                    transform: translate(2px, 2px);
                    box-shadow: 1px 1px 0 var(--drop);
                }
                @media (prefers-reduced-motion: reduce) {
                    .ft-dot {
                        animation: none;
                    }
                }
                @media (max-width: 1024px) {
                    .ft-grid {
                        grid-template-columns: 1fr 1fr 1fr;
                        gap: 32px;
                    }
                    .ft-brand {
                        grid-column: 1 / -1;
                    }
                }
                @media (max-width: 640px) {
                    .ft {
                        padding: 24px 0 0;
                    }
                    .ft-slip {
                        padding: 22px 20px 26px;
                        border-radius: 20px 20px 0 0;
                    }
                    .ft-top {
                        flex-direction: column;
                        gap: 6px;
                    }
                    .ft-grid {
                        grid-template-columns: 1fr 1fr;
                        gap: 28px 20px;
                        padding: 24px 0;
                    }
                    .ft-logo {
                        width: 56px;
                    }
                    .ft-bottom {
                        flex-direction: column;
                        align-items: flex-start;
                    }
                    .ft-top-btn {
                        margin-left: 0;
                    }
                }
            `}</style>
        </footer>
    );
}
