"use client";

import { useSyncExternalStore } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";

/* One shared Supabase Realtime Presence channel for the whole site.
   Every open tab shares a small note about itself: where it is (page + home section),
   phone or desktop, a rough place from the browser's timezone, and whether it is the
   site owner (signed into /admin). Nothing is stored; a tab drops out when it closes.

   Used by: the footer (online count, where people are), the contact postcard
   ("Naufal is online"), "N reading this" on posts, and the admin live panel. */

export type PresenceMeta = {
    role: "visitor" | "owner";
    path: string;
    section: string;
    device: "desktop" | "mobile";
    place: string;
    since: number;
};
export type Person = PresenceMeta & { key: string };
type Snapshot = { connected: boolean; people: Person[]; me: string };

const listeners = new Set<() => void>();
let snapshot: Snapshot = { connected: false, people: [], me: "" };
let started = false;
let channel: RealtimeChannel | null = null;
let ready = false;
let mine: PresenceMeta | null = null;
let trackTimer: ReturnType<typeof setTimeout> | null = null;

export function visitorId() {
    try {
        let id = localStorage.getItem("fvl-visitor-id") || "";
        if (!id) {
            id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
            localStorage.setItem("fvl-visitor-id", id);
        }
        return id;
    } catch {
        return Math.random().toString(36).slice(2);
    }
}

/** "Asia/Kuala_Lumpur" -> "Kuala Lumpur" */
export function placeFromTimezone() {
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        return (tz.split("/").pop() || "").replace(/_/g, " ").slice(0, 22) || "Somewhere";
    } catch {
        return "Somewhere";
    }
}

function emit(next: Partial<Snapshot>) {
    snapshot = { ...snapshot, ...next };
    listeners.forEach((l) => l());
}

function readState() {
    if (!channel) return;
    const state = channel.presenceState() as Record<string, (PresenceMeta & { presence_ref?: string })[]>;
    const people: Person[] = [];
    Object.entries(state).forEach(([key, metas]) => {
        if (!metas || !metas.length) return;
        // one browser can have several tabs: owner if any tab is the admin, otherwise its latest tab
        const owner = metas.find((m) => m.role === "owner");
        const m = owner || metas[metas.length - 1];
        people.push({ key, role: m.role, path: m.path, section: m.section, device: m.device, place: m.place, since: Math.min(...metas.map((x) => x.since || Date.now())) });
    });
    emit({ people });
}

function flushTrack() {
    trackTimer = null;
    if (channel && ready && mine) channel.track(mine);
}

/** Update this tab's note (path, section, role). Sent at most about once a second. */
export function updatePresence(partial: Partial<PresenceMeta>) {
    if (!mine) return;
    const next = { ...mine, ...partial };
    if (JSON.stringify(next) === JSON.stringify(mine)) return;
    mine = next;
    if (!trackTimer) trackTimer = setTimeout(flushTrack, 900);
}

/** Join the shared channel (once per tab). */
export function startPresence(initial: Partial<PresenceMeta>) {
    if (started) {
        updatePresence(initial);
        return;
    }
    started = true;
    const me = visitorId();
    mine = {
        role: "visitor",
        path: "/",
        section: "",
        device: window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 760 ? "mobile" : "desktop",
        place: placeFromTimezone(),
        since: Date.now(),
        ...initial,
    };
    emit({ me });
    import("@/lib/supabase")
        .then(({ supabase }) => {
            const ch = supabase.channel("site-presence", { config: { presence: { key: me } } });
            channel = ch;
            ch.on("presence", { event: "sync" }, readState).subscribe((status) => {
                ready = status === "SUBSCRIBED";
                if (ready) {
                    emit({ connected: true });
                    flushTrack();
                }
                if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") emit({ connected: false });
            });
        })
        .catch(() => emit({ connected: false })); // Supabase not configured: features hide themselves
}

/** Everyone on the site right now (live). */
const subscribe = (l: () => void) => {
    const fn = () => l();
    listeners.add(fn);
    return () => {
        listeners.delete(fn);
    };
};
const EMPTY: Snapshot = { connected: false, people: [], me: "" };
export function useLivePresence(): Snapshot {
    return useSyncExternalStore(subscribe, () => snapshot, () => EMPTY);
}

/* ---------- helpers for showing it ---------- */

const HOME_SECTIONS: Record<string, string> = {
    home: "Home",
    projects: "Projects",
    snippets: "Snippets",
    testimonials: "Testimonials",
    "blog-latest": "Journal",
    contact: "Contact",
    "site-footer": "Footer",
};

/** A short name for where someone is: "Projects", "Journal post", "About"... */
export function whereLabel(p: Pick<PresenceMeta, "path" | "section">) {
    if (p.path === "/") return HOME_SECTIONS[p.section] || "Home";
    if (p.path.startsWith("/blog/")) return "Journal post";
    if (p.path.startsWith("/blog")) return "Journal";
    if (p.path.startsWith("/projects/")) return "Project page";
    if (p.path.startsWith("/projects")) return "All projects";
    if (p.path.startsWith("/snippets")) return "Snippets";
    if (p.path.startsWith("/about")) return "About";
    if (p.path.startsWith("/admin")) return "Admin";
    return p.path;
}

export const visitorsOnly = (people: Person[]) => people.filter((p) => p.role !== "owner");
