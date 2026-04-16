"use client";
import Link from "next/link";
import { data } from "../data/content";
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";

export default function Navbar() {
    const [activeSection, setActiveSection] = useState("");
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    useEffect(() => {
        // Handle hash changes (clicks)
        const handleHashChange = () => {
            setActiveSection(window.location.hash);
        };

        // Handle scroll to update active section
        const handleScroll = () => {
            const sections = ["contact", "faq", "team"];

            // Check if we are at the top of the page
            if (window.scrollY < 100) {
                setActiveSection("");
                return;
            }

            for (const section of sections) {
                const element = document.getElementById(section);
                if (element) {
                    const rect = element.getBoundingClientRect();
                    // If the top of the section is near the top of the viewport
                    if (rect.top <= 150 && rect.bottom >= 150) {
                        setActiveSection(`#${section}`);
                        return;
                    }
                }
            }
        };

        // Set initial
        handleHashChange();
        handleScroll();

        window.addEventListener('hashchange', handleHashChange);
        window.addEventListener('scroll', handleScroll);

        return () => {
            window.removeEventListener('hashchange', handleHashChange);
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    const getLinkClass = (hash) => {
        const isActive = activeSection === hash || (hash === "#" && activeSection === "");
        return isActive
            ? "px-4 py-2.5 bg-[#F0DFC0] text-[#1a1a1a] font-bold rounded-full text-center transition-transform hover:scale-[1.02] text-sm"
            : "px-4 py-2.5 hover:bg-white/5 rounded-full text-center transition-colors text-sm";
    };

    return (
        <>
            <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-5xl px-4">
                <nav className="bg-[#14120f]/40 backdrop-blur-xl rounded-full px-5 py-2.5 flex items-center justify-between md:justify-start gap-6 border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)]">
                    <div className="flex shrink-0 items-center gap-2 md:gap-3 pr-4 md:pr-8 border-none md:border-r border-white/10">
                        <div className="w-8 h-8 relative">
                            <svg viewBox="0 0 100 100" className="w-full h-full fill-[#F0DFC0]">
                                <path d="M50 0 L93.3 25 L93.3 75 L50 100 L6.7 75 L6.7 25 Z" />
                            </svg>
                        </div>
                        <span className="font-sans font-bold not-italic text-base md:text-xl tracking-[2px] md:tracking-[3px] text-[#F0DFC0] uppercase drop-shadow-md">{data.name}</span>
                    </div>

                    <div className="hidden md:flex flex-1 items-center justify-between gap-1 text-sm font-semibold tracking-[0.5px] text-[#e6d5c3]">
                        <a href="#" className={getLinkClass("#")}>Home</a>
                        <a href="#team" className={getLinkClass("#team")}>Sync Flow</a>
                        <a href="#faq" className={getLinkClass("#faq")}>FAQ</a>
                        <a href="#contact" className={getLinkClass("#contact")}>Contact</a>
                    </div>

                    <div className="hidden md:flex shrink-0 items-center rounded-full border border-white/10 bg-[#1a1714]/85 p-1.5 shadow-[0_0_28px_rgba(240,223,192,0.08)]">
                        <Link
                            href="/register"
                            className="rounded-full bg-[#F0DFC0] px-5 py-2 text-sm font-bold uppercase tracking-[0.12em] text-[#1a1a1a] transition-transform hover:scale-[1.02]"
                        >
                            Sign Up
                        </Link>
                        <Link
                            href="/login"
                            className="rounded-full px-5 py-2 text-sm font-semibold uppercase tracking-[0.12em] text-[#F0DFC0] transition-colors hover:bg-white/5"
                        >
                            Login
                        </Link>
                    </div>

                    <button
                        className="md:hidden p-2.5 -mr-1 text-[#F0DFC0] rounded-xl hover:bg-white/5 transition-colors touch-manipulation"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        aria-label="Toggle menu"
                    >
                        {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </nav>
            </div>

            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-40 bg-[#0a0806]/97 backdrop-blur-2xl flex flex-col items-center justify-center pt-24 pb-safe pb-8 px-6 md:hidden overflow-hidden">
                    {/* Mobile nav links — large touch targets */}
                    <div className="flex flex-col gap-3 w-full max-w-sm mb-10">
                        <a href="#" className="py-4 px-6 text-center font-bold text-lg text-[#F0DFC0] rounded-2xl border border-white/5 bg-white/5 active:bg-white/10 transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Home</a>
                        <a href="#team" className="py-4 px-6 text-center font-bold text-lg text-[#e6d5c3] rounded-2xl border border-white/5 hover:bg-white/5 active:bg-white/10 transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Sync Flow</a>
                        <a href="#faq" className="py-4 px-6 text-center font-bold text-lg text-[#e6d5c3] rounded-2xl border border-white/5 hover:bg-white/5 active:bg-white/10 transition-colors" onClick={() => setIsMobileMenuOpen(false)}>FAQ</a>
                        <a href="#contact" className="py-4 px-6 text-center font-bold text-lg text-[#e6d5c3] rounded-2xl border border-white/5 hover:bg-white/5 active:bg-white/10 transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Contact</a>
                    </div>
                    <div className="flex flex-col gap-3 w-full max-w-sm mt-auto">
                        <Link
                            href="/register"
                            className="w-full rounded-2xl bg-[#F0DFC0] px-5 py-4 text-center text-sm font-bold uppercase tracking-[0.12em] text-[#1a1a1a] transition-transform active:scale-95"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Sign Up
                        </Link>
                        <Link
                            href="/login"
                            className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-center text-sm font-semibold uppercase tracking-[0.12em] text-[#F0DFC0] transition-colors active:bg-white/10"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Login
                        </Link>
                    </div>
                </div>
            )}
        </>
    );
}
