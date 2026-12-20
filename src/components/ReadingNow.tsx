"use client";

import { usePathname } from "next/navigation";
import { Courier_Prime } from "next/font/google";
import { useLivePresence, visitorsOnly } from "@/lib/livePresence";

const courier = Courier_Prime({ subsets: ["latin"], weight: ["700"], display: "swap" });

/** A small live note, "3 reading this now", shown while 2+ people have this same page open. */
export default function ReadingNow({ verb = "reading this" }: { verb?: string }) {
    const path = usePathname() || "";
    const { connected, people } = useLivePresence();
    const here = visitorsOnly(people).filter((p) => p.path === path).length;
    if (!connected || here < 2) return null;

    return (
        <div className={`rn ${courier.className}`} role="status" aria-live="polite">
            <span className="rn-dot" />
            {here} {verb} now
            <style jsx>{`
                .rn {
                    position: fixed;
                    right: 20px;
                    bottom: 20px;
                    z-index: 980;
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 14px 8px 12px;
                    border-radius: 999px;
                    background: #fbfcfd;
                    border: 1px solid rgba(13, 42, 66, 0.14);
                    box-shadow: 0 -2px 0 #dbe7ef inset, 0 10px 22px -12px rgba(13, 42, 66, 0.5);
                    color: #0d2a42;
                    font-size: 12px;
                    letter-spacing: 0.08em;
                    animation: rn-in 0.5s cubic-bezier(0.22, 1, 0.36, 1);
                }
                :global(.dark) .rn {
                    background: #14191d;
                    border-color: rgba(255, 255, 255, 0.12);
                    box-shadow: 0 10px 22px -12px rgba(0, 0, 0, 0.9);
                    color: #e9eef2;
                }
                .rn-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: #2f8f5b;
                    box-shadow: 0 0 0 3px rgba(47, 143, 91, 0.2);
                }
                @keyframes rn-in {
                    from {
                        opacity: 0;
                        transform: translateY(8px);
                    }
                }
                @media (prefers-reduced-motion: reduce) {
                    .rn {
                        animation: none;
                    }
                }
            `}</style>
        </div>
    );
}
