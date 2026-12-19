"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Shield, Mail, Lock, Eye, EyeOff, AlertCircle, ArrowRight, Home as HomeIcon, Github, Linkedin, FileText, User, Code, Layout, MessageSquare, BookOpen, Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { Courier_Prime } from "next/font/google";
import "@/components/Admin/admin-skin.css";

const courier = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], display: "swap", variable: "--font-courier" });

/**
 * ============================================================================
 * INTERNAL COMPONENTS (Private to LoginView)
 * ============================================================================
 */

export default function LoginView() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { theme, toggleTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const router = useRouter();

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const res = await signIn("credentials", {
                email,
                password,
                redirect: false,
            });

            if (res?.error) {
                const errorMap: Record<string, string> = {
                    "invalid-email": "Email address not recognized.",
                    "invalid-password": "Incorrect password.",
                };
                setError(errorMap[res.error] || "Authentication failed.");
                setLoading(false);
            } else {
                // return to where sign-in was asked for (same-site paths only), e.g. the Spotify connect link
                const next = new URLSearchParams(window.location.search).get("callbackUrl");
                const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : "/admin";
                if (safe.startsWith("/api/")) {
                    window.location.assign(safe); // API routes need a full page load, not client navigation
                    return;
                }
                router.push(safe);
                router.refresh();
            }
        } catch (err) {
            setError("An unexpected error occurred.");
            setLoading(false);
        }
    };

    return (
        <div className={`admin-skin admin-login ${courier.variable}`}>
            <main className="al-main">
                {/* the sign-in card is a file slip, like the site's "view all" files */}
                <div className="al-file">
                    <span className="al-page" aria-hidden="true" />
                    <div className="al-slip">
                        <div className="al-top">
                            <span className="al-k">FILE:: N°00</span>
                            <span className="al-k al-k-r">ADMIN · RESTRICTED</span>
                        </div>

                        <div className="al-brand">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img className="al-logo al-logo-light" src="/assets/NameLogo.png" alt="FVL" />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img className="al-logo al-logo-dark" src="/assets/NameLogo-dark.png" alt="" aria-hidden="true" />
                            <div>
                                <h1 className="al-title">Admin Portal</h1>
                                <p className="al-sub">Sign in to manage the portfolio.</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="al-form">
                            {/* Field: Identity */}
                            <label className="al-field">
                                <span className="al-label">Email</span>
                                <span className="al-input-wrap">
                                    <Mail size={18} strokeWidth={2} className="al-icon" />
                                    <input
                                        type="email"
                                        required
                                        className="al-input"
                                        placeholder="admin@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </span>
                            </label>

                            {/* Field: Security Key */}
                            <label className="al-field">
                                <span className="al-label">Password</span>
                                <span className="al-input-wrap">
                                    <Lock size={18} strokeWidth={2} className="al-icon" />
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        required
                                        className="al-input al-input-pw"
                                        placeholder="••••••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="al-eye"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </span>
                            </label>

                            {error && (
                                <div className="al-error" role="alert">
                                    <AlertCircle size={18} className="shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <button type="submit" disabled={loading} className="admin-login-btn al-btn">
                                {loading ? (
                                    <div className="al-spin" />
                                ) : (
                                    <>
                                        <Shield size={18} strokeWidth={2} />
                                        <span>Sign in</span>
                                        <ArrowRight size={18} strokeWidth={2} />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="al-foot">
                            <span className="al-k">© {new Date().getFullYear()} FVLNZM.MY</span>
                            <a href="/" className="al-back">
                                ← Back to site
                            </a>
                        </div>
                    </div>
                </div>
            </main>

            {/* Menu Bar (Dock) - Sync with Navigation.tsx classes */}
            <div className="dock-wrapper">
                <div className="dock">
                    {/* Main Navigation Group */}
                    <div className="dock-group">
                        <a href="/" className="dock-item" data-label="Home">
                            <HomeIcon size={20} />
                            <span className="dock-tooltip">Home</span>
                        </a>
                        <a href="/about" className="dock-item" data-label="About">
                            <User size={20} />
                            <span className="dock-tooltip">About</span>
                        </a>
                        <a href="/#tech-stack" className="dock-item" data-label="Stack">
                            <Code size={20} />
                            <span className="dock-tooltip">Stack</span>
                        </a>
                        <a href="/#projects" className="dock-item" data-label="Project">
                            <Layout size={20} />
                            <span className="dock-tooltip">Project</span>
                        </a>
                        <a href="/#testimonials" className="dock-item" data-label="Feedback">
                            <MessageSquare size={20} />
                            <span className="dock-tooltip">Feedback</span>
                        </a>
                        <a href="/#blog-latest" className="dock-item" data-label="Blog">
                            <BookOpen size={20} />
                            <span className="dock-tooltip">Blog</span>
                        </a>
                        <a href="/#contact" className="dock-item" data-label="Contact">
                            <Mail size={20} />
                            <span className="dock-tooltip">Contact</span>
                        </a>
                    </div>

                    <div className="dock-separator"></div>

                    {/* Socials Group */}
                    <div className="dock-group">
                        <a href="https://github.com/sunquickpapi" target="_blank" rel="noreferrer" className="dock-item" data-label="Code">
                            <Github size={20} />
                            <span className="dock-tooltip">Code</span>
                        </a>
                        <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="dock-item" data-label="Social">
                            <Linkedin size={20} />
                            <span className="dock-tooltip">Social</span>
                        </a>
                        <a href="mailto:admin@example.com" className="dock-item" data-label="Email">
                            <Mail size={20} />
                            <span className="dock-tooltip">Email</span>
                        </a>
                        <a href="#" className="dock-item" data-label="Resume">
                            <FileText size={20} />
                            <span className="dock-tooltip">Resume</span>
                        </a>
                    </div>

                    <div className="dock-separator"></div>

                    {/* Utility Group */}
                    <div className="dock-group">
                        {mounted && (
                            <button
                                onClick={toggleTheme}
                                className="dock-item theme-toggle"
                                data-label={theme === 'dark' ? "Light Mode" : "Dark Mode"}
                            >
                                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                                <span className="dock-tooltip">{theme === 'dark' ? "Light Mode" : "Dark Mode"}</span>
                            </button>
                        )}
                        <div className="px-3 py-1 flex items-center gap-0.5 select-none">
                            <span className="text-[17px] font-black tracking-[-0.05em] text-slate-950">FV</span>
                            <span className="text-[17px] font-black tracking-[-0.05em] text-cyan-500">L</span>
                        </div>
                    </div>
                </div>
            </div>
            <style jsx>{`
                .admin-login {
                    min-height: 100vh;
                    width: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 120px 20px 60px;
                    box-sizing: border-box;
                }
                .al-main {
                    width: 100%;
                    max-width: 460px;
                }
                .al-file {
                    position: relative;
                }
                .al-page {
                    position: absolute;
                    inset: 8px -10px -8px 12px;
                    border-radius: 8px 22px 14px 8px;
                    background: linear-gradient(100deg, #e9eff3, #d9e2e8);
                    box-shadow: 0 10px 22px -12px rgba(13, 42, 66, 0.45);
                    transform: rotate(1.2deg);
                }
                .al-slip {
                    position: relative;
                    padding: 30px 32px 24px 40px;
                    border-radius: 8px 22px 14px 8px;
                    background: var(--sk-paper);
                    box-shadow: var(--sk-shadow);
                }
                /* spine fold */
                .al-slip::before {
                    content: "";
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    left: 14px;
                    width: 1px;
                    background: var(--sk-rule);
                    box-shadow: 1px 0 0 rgba(255, 255, 255, 0.7);
                }
                .al-top,
                .al-foot {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 12px;
                }
                .al-k {
                    font-family: var(--sk-kicker);
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 0.1em;
                    color: var(--sk-blue);
                }
                .al-k-r {
                    color: var(--sk-mute);
                }
                .al-brand {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin: 26px 0 26px;
                    padding-bottom: 22px;
                    border-bottom: 1px dashed var(--sk-rule);
                }
                .al-logo {
                    width: 74px;
                    height: auto;
                    flex: none;
                }
                .al-logo-dark {
                    display: none;
                }
                :global(.dark) .al-logo-light {
                    display: none;
                }
                :global(.dark) .al-logo-dark {
                    display: block;
                }
                .al-title {
                    margin: 0;
                    font-size: 30px;
                    font-weight: 800;
                    letter-spacing: -0.04em;
                    line-height: 1.05;
                    color: var(--sk-ink);
                }
                .al-sub {
                    margin: 6px 0 0;
                    font-size: 14px;
                    color: var(--sk-mute);
                }
                .al-form {
                    display: flex;
                    flex-direction: column;
                    gap: 18px;
                }
                .al-field {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                .al-label {
                    font-family: var(--sk-kicker);
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 0.12em;
                    text-transform: uppercase;
                    color: var(--sk-blue);
                }
                .al-input-wrap {
                    position: relative;
                    display: block;
                }
                .al-input-wrap :global(.al-icon) {
                    position: absolute;
                    left: 14px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: var(--sk-mute);
                    pointer-events: none;
                }
                .al-input {
                    width: 100%;
                    box-sizing: border-box;
                    height: 50px;
                    padding: 0 48px 0 44px;
                    border-radius: 10px;
                    border: 1.5px solid var(--sk-rule);
                    background: var(--sk-field);
                    color: var(--sk-ink);
                    font-size: 16px;
                    font-family: inherit;
                    transition: border-color 0.2s ease, box-shadow 0.2s ease;
                }
                .al-input::placeholder {
                    color: var(--sk-mute);
                    opacity: 0.6;
                }
                .al-input:focus {
                    outline: none;
                    border-color: var(--sk-ink-2);
                    box-shadow: 0 0 0 3px rgba(58, 153, 201, 0.2);
                }
                .al-input-wrap:focus-within :global(.al-icon) {
                    color: var(--sk-ink);
                }
                .al-eye {
                    position: absolute;
                    right: 6px;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 38px;
                    height: 38px;
                    display: grid;
                    place-items: center;
                    border: 0;
                    border-radius: 8px;
                    background: transparent;
                    color: var(--sk-mute);
                    cursor: pointer;
                }
                .al-eye:hover {
                    color: var(--sk-ink);
                    background: var(--sk-hover);
                }
                .al-error {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 12px 14px;
                    border-radius: 10px;
                    border: 1px dashed rgba(192, 57, 43, 0.5);
                    background: rgba(192, 57, 43, 0.06);
                    color: #c0392b;
                    font-size: 14px;
                    font-weight: 600;
                }
                .al-btn {
                    margin-top: 6px;
                    height: 52px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    font-size: 16px;
                    cursor: pointer;
                }
                .al-btn:disabled {
                    cursor: wait;
                    opacity: 0.85;
                }
                .al-spin {
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    border: 2.5px solid currentColor;
                    border-top-color: transparent;
                    animation: al-spin 0.8s linear infinite;
                }
                @keyframes al-spin {
                    to {
                        transform: rotate(360deg);
                    }
                }
                .al-foot {
                    margin-top: 24px;
                    padding-top: 16px;
                    border-top: 1px dashed var(--sk-rule);
                }
                .al-back {
                    font-size: 13px;
                    font-weight: 600;
                    color: var(--sk-ink-2);
                    text-decoration: none;
                }
                .al-back:hover {
                    text-decoration: underline;
                }
                :global(.dark) .al-slip::before {
                    box-shadow: none;
                }
                /* the dock's wordmark is hard-coded near-black; keep it readable in dark mode */
                :global(.dark) .admin-login :global(.dock .text-slate-950) {
                    color: #e9eef2;
                }
                :global(.dark) .al-page {
                    background: linear-gradient(100deg, #1a2026, #11161a);
                }
                :global(.dark) .al-error {
                    color: #ff8a7a;
                }
                @media (max-width: 480px) {
                    .al-slip {
                        padding: 24px 20px 20px 30px;
                    }
                    .al-slip::before {
                        left: 10px;
                    }
                    .al-k-r {
                        display: none;
                    }
                    .al-logo {
                        width: 58px;
                    }
                    .al-title {
                        font-size: 26px;
                    }
                }
            `}</style>
        </div>
    );
}
