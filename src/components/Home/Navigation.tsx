"use client";

import { Home, Layout, MessageSquare, BookOpen, Mail, Github, Linkedin, FileText, Sun, Moon, Menu, X, ChevronUp, ChevronDown, FileCode, Briefcase, ArrowUpRight, Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { Courier_Prime } from "next/font/google";
import { isPageReady, onPageReady } from "@/lib/pageReady";

const courier = Courier_Prime({ subsets: ["latin"], weight: ["700"], display: "swap" });

/** Loading progress for the nav bar while the home page content loads (eases toward 90%, then 100% on ready). */
function useLoadProgress() {
    const [p, setP] = useState(0);
    const [phase, setPhase] = useState<"run" | "done" | "gone">("run");
    useEffect(() => {
        if (isPageReady()) {
            setPhase("gone");
            return;
        }
        let cur = 0;
        const id = window.setInterval(() => {
            cur = Math.min(90, cur + (90 - cur) * 0.035 + 0.12);
            setP(cur);
        }, 60);
        let t: number | undefined;
        const off = onPageReady(() => {
            window.clearInterval(id);
            setP(100);
            setPhase("done");
            t = window.setTimeout(() => setPhase("gone"), 1250);
        });
        return () => {
            window.clearInterval(id);
            if (t) window.clearTimeout(t);
            off();
        };
    }, []);
    return { p, phase };
}

export default function Navigation() {
    const { theme, toggleTheme } = useTheme();
    const [profile, setProfile] = useState<any>(null);
    const [mounted, setMounted] = useState(false);
    const [activeSection, setActiveSection] = useState("home");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [showBackToTop, setShowBackToTop] = useState(false);
    const [atTop, setAtTop] = useState(true);
    const [hireOpen, setHireOpen] = useState(false);
    const hireRef = useRef<HTMLDivElement>(null);
    const load = useLoadProgress();
    // section we are gliding to from a nav click; while set, the scroll-spy leaves the highlight alone
    const glideTo = useRef<string | null>(null);
    const glideRaf = useRef(0);

    // Close the Hire Me menu on outside click or Escape
    useEffect(() => {
        if (!hireOpen) return;
        const onPointer = (e: PointerEvent) => {
            if (hireRef.current && !hireRef.current.contains(e.target as Node)) setHireOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setHireOpen(false);
        };
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [hireOpen]);

    useEffect(() => {
        setMounted(true);
        fetch("/api/profile")
            .then((res) => res.json())
            .then((data) => setProfile(data));

        // Intersection Observer to track active section
        const observerOptions = {
            threshold: 0.3, // Trigger when 30% of the section is visible
            rootMargin: "-20% 0px -20% 0px" // Focus more on the center of the viewport
        };

        const observerCallback = (entries: IntersectionObserverEntry[]) => {
            if (glideTo.current) return; // a nav click is gliding there; don't flicker through the sections in between
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    setActiveSection(entry.target.id);
                }
            });
        };

        const observer = new IntersectionObserver(observerCallback, observerOptions);

        // Sections to observe
        const sections = ["home", "projects", "snippets", "testimonials", "blog-latest", "contact"];
        sections.forEach((id) => {
            const el = document.getElementById(id);
            if (el) observer.observe(el);
        });

        // Handle initial hash for "auto-tap" feel
        const hash = window.location.hash.replace("#", "");
        if (hash && sections.includes(hash)) {
            setActiveSection(hash);
        }

        const handleScroll = () => {
            setShowBackToTop(window.scrollY > 500);
            // Hysteresis: collapse past 80px, expand again only near the very top,
            // so small scroll jitters around one threshold don't make it flicker.
            const y = window.scrollY;
            setAtTop((prev) => (prev ? y < 80 : y < 24));
        };

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        // the viewer takes over (wheel, touch, keys): stop gliding right where they are
        const stopGlide = () => {
            if (!glideTo.current) return;
            cancelAnimationFrame(glideRaf.current);
            glideTo.current = null;
            document.documentElement.style.scrollBehavior = "";
        };
        window.addEventListener("wheel", stopGlide, { passive: true });
        window.addEventListener("touchstart", stopGlide, { passive: true });
        window.addEventListener("keydown", stopGlide);
        return () => {
            observer.disconnect();
            window.removeEventListener("scroll", handleScroll);
            window.removeEventListener("wheel", stopGlide);
            window.removeEventListener("touchstart", stopGlide);
            window.removeEventListener("keydown", stopGlide);
            cancelAnimationFrame(glideRaf.current);
        };
    }, []);

    const hireLinks = [
        {
            label: "GitHub",
            hint: "See my code",
            href: profile?.github_url || "https://github.com/sunquickpapi",
            icon: Github,
            external: true,
        },
        {
            label: "LinkedIn",
            hint: "Connect with me",
            href: profile?.linkedin_url || "https://www.linkedin.com/in/muhammad-naufal-bin-mohd-nizam-0603b2279",
            icon: Linkedin,
            external: true,
        },
        {
            label: "Email",
            hint: "Send me a message",
            href: profile?.email ? `mailto:${profile.email}` : "#contact",
            icon: Mail,
            external: false,
        },
        {
            label: "Resume",
            hint: "Download PDF",
            href: profile?.resume_url || "/assets/resume.pdf",
            icon: FileText,
            download: true,
        },
    ];

    /* Nav clicks glide to the section with one eased motion (slow start, slow landing), its length
       scaled to the distance, instead of the browser's quick jump. The landing spot is re-measured
       every frame, so images loading above it can't make it stop short or overshoot. */
    const glide = (id: string) => {
        const el = id === "home" ? null : document.getElementById(id);
        if (id !== "home" && !el) return false;
        const html = document.documentElement;
        const target = () => {
            const max = html.scrollHeight - window.innerHeight;
            if (!el) return 0;
            const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
            return Math.max(0, Math.min(max, el.getBoundingClientRect().top + window.scrollY - margin));
        };
        cancelAnimationFrame(glideRaf.current);
        setActiveSection(id);
        const startY = window.scrollY;
        const dist = Math.abs(target() - startY);
        if (dist < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            html.style.scrollBehavior = "auto";
            window.scrollTo(0, target());
            html.style.scrollBehavior = "";
            return true;
        }
        const dur = Math.min(1300, Math.max(600, 420 + dist * 0.2));
        const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        glideTo.current = id;
        html.style.scrollBehavior = "auto"; // the page's CSS smooth scrolling would fight the per-frame steps
        const t0 = performance.now();
        const step = (now: number) => {
            const p = Math.min(1, (now - t0) / dur);
            window.scrollTo(0, startY + (target() - startY) * ease(p));
            if (p < 1) {
                glideRaf.current = requestAnimationFrame(step);
            } else {
                glideTo.current = null;
                html.style.scrollBehavior = "";
            }
        };
        glideRaf.current = requestAnimationFrame(step);
        return true;
    };

    const goTo = (e: React.MouseEvent, id: string) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // new tab etc.: leave it to the browser
        if (!glide(id)) return; // section not on this page: normal link
        e.preventDefault();
        window.history.replaceState(null, "", id === "home" ? window.location.pathname : `#${id}`);
    };

    // the dark-mode copy only matches the standard FVL logo; a different logo set in admin is shown as it is
    const hasDarkLogo = !profile?.logo_url || /NameLogo\.png$/i.test(profile.logo_url);

    const scrollToTop = () => {
        glide("home");
    };

    const navItems: { id: string; label: string; short?: string; icon: typeof Home; href?: string }[] = [
        { id: "home", label: "Home", icon: Home },
        { id: "projects", label: "Project", short: "Projects", icon: Layout },
        { id: "snippets", label: "Snippets", icon: FileCode },
        { id: "testimonials", label: "Testimonials", icon: MessageSquare },
        { id: "blog-latest", label: "Blog", icon: BookOpen },
        { id: "contact", label: "Contacts", short: "Contact", icon: Mail },
    ];

    return (
        <>
            {/* Mobile Menu Trigger */}
            <button
                className={`mobile-menu-trigger ${isMenuOpen ? 'active' : ''}`}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label="Toggle Menu"
            >
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Mobile menu: a paper index card that slides up, everything on one sheet (no scrolling) */}
            <div className={`mobile-menu-overlay ${isMenuOpen ? "open" : ""}`} onClick={() => setIsMenuOpen(false)}>
                <div
                    className={`mobile-menu-drawer mnav ${isMenuOpen ? "open" : ""}`}
                    onClick={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Menu"
                >
                    <button type="button" className="mnav-grip" aria-label="Close menu" onClick={() => setIsMenuOpen(false)} />

                    <div className="mnav-head">
                        <span className="mnav-logo">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={profile?.logo_url || "/assets/NameLogo.png"} alt="FVL" />
                        </span>
                        <div className="mnav-id">
                            <span className={`mnav-kicker ${courier.className}`}>FILE:: NAV</span>
                            <span className="mnav-name">Naufal Nizam</span>
                            <span className="mnav-role">{profile?.role || "Intelligent System Engineer"}</span>
                        </div>
                        {mounted && (
                            <button
                                type="button"
                                className="mnav-theme"
                                onClick={toggleTheme}
                                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                            >
                                <span className="mnav-stamp">
                                    {theme === "dark" ? <Sun size={17} strokeWidth={2.1} /> : <Moon size={17} strokeWidth={2.1} />}
                                </span>
                                <span className={`mnav-link-label ${courier.className}`}>{theme === "dark" ? "Light" : "Dark"}</span>
                            </button>
                        )}
                    </div>

                    <nav className="mnav-grid" aria-label="Sections">
                        {navItems.map((item, i) => {
                            const Icon = item.icon;
                            const active = activeSection === item.id;
                            return (
                                <a
                                    key={item.id}
                                    href={item.href || `#${item.id}`}
                                    className={`mnav-tile ${active ? "is-active" : ""}`}
                                    style={{ "--i": i } as React.CSSProperties}
                                    aria-current={active ? "true" : undefined}
                                    onClick={(e) => {
                                        setIsMenuOpen(false);
                                        if (!item.href) goTo(e, item.id);
                                    }}
                                >
                                    <span className={`mnav-no ${courier.className}`}>N°{String(i + 1).padStart(2, "0")}</span>
                                    <span className="mnav-tile-row">
                                        <Icon size={18} strokeWidth={2.1} />
                                        <span className="mnav-label">{item.short || item.label}</span>
                                    </span>
                                </a>
                            );
                        })}
                    </nav>

                    <div className="mnav-rule" aria-hidden="true" />

                    <div className="mnav-links">
                        {hireLinks.map((link, i) => {
                            const Icon = link.icon;
                            return (
                                <a
                                    key={link.label}
                                    href={link.href}
                                    className="mnav-link"
                                    style={{ "--i": i + 6 } as React.CSSProperties}
                                    {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                                    {...(link.download ? { download: true } : {})}
                                    onClick={() => setIsMenuOpen(false)}
                                >
                                    <span className="mnav-stamp"><Icon size={18} strokeWidth={2.1} /></span>
                                    <span className={`mnav-link-label ${courier.className}`}>{link.label}</span>
                                </a>
                            );
                        })}
                    </div>

                </div>
            </div>

            {/* Mobile Floating Buttons */}
            <div className="mobile-floating-actions">
                {/* Bottom Left: Back to Top */}
                <button
                    className={`floating-btn back-to-top ${showBackToTop ? 'visible' : ''}`}
                    onClick={scrollToTop}
                    aria-label="Back to top"
                >
                    <ChevronUp size={24} strokeWidth={2.5} />
                </button>

                {/* Bottom Right: Socials */}
                <div className="social-floating-group">
                    <a
                        href="https://github.com/sunquickpapi"
                        target="_blank"
                        className="floating-btn"
                        aria-label="GitHub"
                    >
                        <Github size={20} />
                    </a>
                    <a
                        href="https://www.linkedin.com/in/muhammad-naufal-bin-mohd-nizam-0603b2279"
                        target="_blank"
                        className="floating-btn"
                        aria-label="LinkedIn"
                    >
                        <Linkedin size={20} />
                    </a>
                </div>
            </div>

            <nav className={`dock-wrapper ${atTop ? "is-expanded" : ""}`}>
                <div className={`dock ${load.phase === "run" ? "is-loading" : ""}`}>
                    {load.phase !== "gone" && (
                        /* loading: the bar is a paper slip "opening the file", an airmail stripe fills along its foot */
                        <div
                            className={`dock-load ${load.phase === "done" ? "is-done" : ""}`}
                            style={{ "--p": load.p } as React.CSSProperties}
                            role="progressbar"
                            aria-label="Loading"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(load.p)}
                        >
                            <span className={`dock-load-k ${courier.className}`}>
                                FILE:: N°00 <i>·</i> {load.phase === "done" ? "READY" : "OPENING"}
                                <span className="dock-load-caret" aria-hidden="true" />
                            </span>
                            <span className={`dock-load-num ${courier.className}`}>
                                {String(Math.round(load.p)).padStart(2, "0")}
                                <small>%</small>
                            </span>
                            <span className="dock-load-track" aria-hidden="true">
                                <span className="dock-load-fill" />
                            </span>
                        </div>
                    )}
                    {/* Logo */}
                    <div className="dock-group">
                        <a href="/admin/login" className="dock-item dock-item-logo" data-label="Admin" aria-label="Admin">
                            <img
                                src={profile?.logo_url || "/assets/NameLogo.png"}
                                alt="FVL"
                                className={`dock-logo w-8 h-8 rounded-full ${hasDarkLogo ? "dock-logo-light" : ""}`}
                            />
                            {/* dark mode: the same logo with light F and L, so it reads on the dark bar */}
                            {hasDarkLogo && (
                                <img src="/assets/NameLogo-dark.png" alt="" aria-hidden="true" className="dock-logo dock-logo-dark w-8 h-8 rounded-full" />
                            )}
                            <span className="dock-tooltip">Admin</span>
                        </a>
                    </div>

                    <div className="dock-separator"></div>

                    {/* Main Sections */}
                    <div className="dock-group">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <a
                                    key={item.id}
                                    href={item.href || `#${item.id}`}
                                    className={`dock-item dock-item-nav ${activeSection === item.id ? "active" : ""}`}
                                    data-label={item.label}
                                    aria-label={item.label}
                                    onClick={(e) => (item.href ? setActiveSection(item.id) : goTo(e, item.id))}
                                >
                                    <span className="dock-icon"><Icon size={20} /></span>
                                    <span className="dock-word">{item.short || item.label}</span>
                                    <span className="dock-tooltip">{item.label}</span>
                                </a>
                            );
                        })}
                    </div>

                    <div className="dock-separator"></div>

                    {/* Theme + Hire Me */}
                    <div className="dock-group dock-group-actions">
                        {mounted && (
                            <button
                                onClick={toggleTheme}
                                className="dock-item theme-toggle"
                                data-label={theme === 'dark' ? "Light Mode" : "Dark Mode"}
                                aria-label={theme === 'dark' ? "Switch to light mode" : "Switch to dark mode"}
                            >
                                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                                <span className="dock-tooltip">{theme === 'dark' ? "Light Mode" : "Dark Mode"}</span>
                            </button>
                        )}

                        <div className={`hire ${hireOpen ? "is-open" : ""}`} ref={hireRef}>
                            <button
                                type="button"
                                className="hire-btn"
                                aria-haspopup="menu"
                                aria-expanded={hireOpen}
                                aria-controls="hire-menu"
                                onClick={() => setHireOpen((o) => !o)}
                            >
                                <Briefcase size={16} strokeWidth={2.25} />
                                <span>Hire Me</span>
                                <ChevronDown size={14} strokeWidth={2.5} className="hire-chevron" />
                            </button>

                            <div id="hire-menu" className="hire-menu" role="menu" aria-hidden={!hireOpen}>
                                {hireLinks.map((link, i) => {
                                    const Icon = link.icon;
                                    return (
                                        <a
                                            key={link.label}
                                            href={link.href}
                                            role="menuitem"
                                            tabIndex={hireOpen ? 0 : -1}
                                            className="hire-item"
                                            style={{ transitionDelay: hireOpen ? `${40 + i * 35}ms` : "0ms" }}
                                            {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                                            {...(link.download ? { download: true } : {})}
                                            onClick={() => setHireOpen(false)}
                                        >
                                            <span className="hire-item-icon"><Icon size={17} /></span>
                                            <span className="hire-item-text">
                                                <span className="hire-item-label">{link.label}</span>
                                                <span className="hire-item-hint">{link.hint}</span>
                                            </span>
                                            {link.download ? (
                                                <Download size={15} className="hire-item-arrow" />
                                            ) : (
                                                <ArrowUpRight size={15} className="hire-item-arrow" />
                                            )}
                                        </a>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </nav>
        </>
    );
}
