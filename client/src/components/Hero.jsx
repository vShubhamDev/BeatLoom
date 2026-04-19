"use client";
import { data } from "../data/content";
import { BackgroundPaths } from "./ui/background-paths";

export default function Hero() {
    return (
        <section id="hero-section" className="relative h-screen w-full">
            <BackgroundPaths 
                title="BeatLoom" 
                subtitle="Music in perfect sync, across all your devices."
                actionLabel="Join a Room"
            />
            
            <div className="absolute bottom-12 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-4 z-20 pointer-events-none">
                <span className="text-[10px] uppercase tracking-[0.2em] text-white/60 font-medium">
                    Scroll to discover
                </span>
                <a
                    href="#about"
                    className="relative h-14 w-7 overflow-hidden rounded-full border border-white/20 flex justify-center p-2 hover:border-white/40 transition-colors pointer-events-auto"
                >
                    <div className="w-1.5 h-2.5 bg-[#1ed760] rounded-full animate-scroll-mouse"></div>
                </a>
            </div>
        </section>
    );
}
