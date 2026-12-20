"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { startPresence, updatePresence } from "@/lib/livePresence";

const HOME_SECTIONS = ["home", "projects", "snippets", "testimonials", "blog-latest", "contact", "site-footer"];

/** Shares this tab's page (and, on the homepage, the section in view) with the live presence channel.
 *  Renders nothing. Signed-in admin pages count as the owner being online. */
export default function PresenceBeacon() {
    const path = usePathname() || "/";

    useEffect(() => {
        const owner = path.startsWith("/admin") && !path.startsWith("/admin/login");
        startPresence({ path, role: owner ? "owner" : "visitor", section: "" });
    }, [path]);

    // on the homepage: which section is mostly on screen
    useEffect(() => {
        if (path !== "/") return;
        const seen = new Map<string, number>();
        let io: IntersectionObserver | null = null;
        let tries = 0;
        let poll: ReturnType<typeof setTimeout> | null = null;

        const attach = () => {
            const els = HOME_SECTIONS.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
            // sections load their data first; wait for them to appear
            if (els.length < 3 && tries++ < 20) {
                poll = setTimeout(attach, 500);
                return;
            }
            io = new IntersectionObserver(
                (entries) => {
                    entries.forEach((e) => seen.set(e.target.id, e.intersectionRatio * e.boundingClientRect.height));
                    let best = "";
                    let most = 0;
                    seen.forEach((v, k) => {
                        if (v > most) {
                            most = v;
                            best = k;
                        }
                    });
                    if (best) updatePresence({ section: best });
                },
                { threshold: [0, 0.25, 0.5, 0.75, 1] }
            );
            els.forEach((el) => io!.observe(el));
        };
        attach();
        return () => {
            if (poll) clearTimeout(poll);
            io?.disconnect();
        };
    }, [path]);

    return null;
}
