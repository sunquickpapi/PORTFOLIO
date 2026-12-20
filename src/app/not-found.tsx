"use client";

import Link from "next/link";
import { Courier_Prime } from "next/font/google";
import { ArrowLeft, FolderOpen } from "lucide-react";
import PixelField from "@/components/Home/PixelField";

const courier = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], display: "swap", variable: "--font-courier" });

/* 404: a missing "file" from the site's index, in the same paper style, light and dark. */
export default function NotFound() {
    return (
        <main className={`nf ${courier.variable}`}>
            <PixelField />
            <div className="nf-file">
                <span className="nf-page" aria-hidden="true" />
                <div className="nf-slip">
                    <div className="nf-top">
                        <span className="nf-k">FILE:: N°404</span>
                        <span className="nf-k nf-mute">STATUS · MISSING</span>
                    </div>
                    <div className="nf-body">
                        <span className="nf-ico" aria-hidden="true">
                            <FolderOpen size={26} strokeWidth={1.8} />
                        </span>
                        <h1 className="nf-title">
                            This file isn&apos;t <span>in the index.</span>
                        </h1>
                        <p className="nf-sub">The page you&apos;re looking for was moved, renamed, or never existed. Let&apos;s get you back to something real.</p>
                    </div>
                    <div className="nf-actions">
                        <Link href="/" className="nf-btn nf-btn-main">
                            <ArrowLeft size={17} /> Back to home
                        </Link>
                        <Link href="/projects" className="nf-btn">
                            See projects
                        </Link>
                        <Link href="/blog" className="nf-btn">
                            Read the journal
                        </Link>
                    </div>
                    <span className="nf-k nf-foot">© {new Date().getFullYear()} FVLNZM.MY</span>
                </div>
            </div>

            <style jsx>{`
                .nf {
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
                    min-height: 100vh;
                    display: grid;
                    place-items: center;
                    padding: 40px 20px;
                    box-sizing: border-box;
                    background: var(--portfolio-bg, #f4f8fb);
                    color: var(--ink);
                }
                :global(.dark) .nf {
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
                    background: var(--portfolio-bg, #0a0a0a);
                }
                .nf-file {
                    position: relative;
                    z-index: 1;
                    width: 100%;
                    max-width: 560px;
                }
                .nf-page {
                    position: absolute;
                    inset: 10px -10px -10px 14px;
                    border-radius: 8px 24px 16px 8px;
                    background: var(--page);
                    box-shadow: 0 12px 26px -14px rgba(13, 42, 66, 0.45);
                    transform: rotate(1.4deg);
                }
                .nf-slip {
                    position: relative;
                    padding: 30px 36px 26px 46px;
                    border-radius: 8px 24px 16px 8px;
                    background: var(--paper);
                    box-shadow: 0 1px 0 rgba(255, 255, 255, 0.9) inset, 0 0 0 1px var(--line), 0 26px 44px -26px rgba(13, 42, 66, 0.55);
                }
                :global(.dark) .nf-slip {
                    box-shadow: 0 0 0 1px var(--line), 0 26px 44px -22px rgba(0, 0, 0, 0.9);
                }
                .nf-slip::before {
                    content: "";
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    left: 16px;
                    width: 1px;
                    background: var(--rule);
                }
                .nf-k {
                    font-family: var(--kicker);
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 0.12em;
                    color: var(--blue);
                }
                .nf-mute {
                    color: var(--mute);
                }
                .nf-top {
                    display: flex;
                    justify-content: space-between;
                    gap: 12px;
                    padding-bottom: 16px;
                    border-bottom: 1px dashed var(--rule);
                }
                .nf-body {
                    padding: 28px 0 24px;
                }
                .nf-ico {
                    display: grid;
                    place-items: center;
                    width: 54px;
                    height: 54px;
                    border-radius: 14px;
                    background: var(--chip);
                    border: 1px solid var(--rule);
                    box-shadow: 0 -3px 0 var(--cap) inset, 0 8px 16px -10px rgba(13, 42, 66, 0.45);
                    color: var(--blue);
                }
                .nf-title {
                    margin: 20px 0 0;
                    font-size: clamp(30px, 5vw, 42px);
                    font-weight: 800;
                    letter-spacing: -0.04em;
                    line-height: 1.05;
                    color: var(--ink);
                }
                .nf-title span {
                    color: var(--blue);
                }
                .nf-sub {
                    margin: 14px 0 0;
                    max-width: 42ch;
                    font-size: 16px;
                    line-height: 1.6;
                    color: var(--mute);
                }
                .nf-actions {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                    padding-top: 22px;
                    border-top: 1px dashed var(--rule);
                }
                .nf :global(.nf-btn) {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    height: 42px;
                    padding: 0 16px;
                    border-radius: 10px;
                    border: 1px solid var(--rule);
                    background: var(--chip);
                    color: var(--ink);
                    font-size: 14px;
                    font-weight: 700;
                    text-decoration: none;
                    box-shadow: 0 -3px 0 var(--cap) inset;
                    transition: transform 0.18s ease, box-shadow 0.18s ease;
                }
                .nf :global(.nf-btn:hover) {
                    transform: translateY(-1px);
                }
                .nf :global(.nf-btn-main) {
                    background: var(--btn);
                    border-color: var(--btn);
                    color: var(--btn-fg);
                    box-shadow: 3px 3px 0 var(--drop);
                }
                .nf :global(.nf-btn-main:hover) {
                    transform: translate(-1px, -1px);
                    box-shadow: 4px 4px 0 var(--drop);
                }
                .nf :global(.nf-btn:focus-visible) {
                    outline: 2px dashed var(--blue);
                    outline-offset: 3px;
                }
                .nf-foot {
                    display: block;
                    margin-top: 22px;
                    font-size: 11px;
                    color: var(--mute);
                }
                @media (max-width: 480px) {
                    .nf-slip {
                        padding: 24px 20px 22px 30px;
                    }
                    .nf-slip::before {
                        left: 10px;
                    }
                    .nf-mute {
                        display: none;
                    }
                }
            `}</style>
        </main>
    );
}
