"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect } from "react";
import {
    ArrowRight,
    Check,
    Headphones,
    KeyRound,
    Radio,
    SlidersHorizontal,
    Waves
} from "lucide-react";

const highlights = [
    "Sync instantly across every room",
    "Universal cross-device playback",
    "Low-latency high-fidelity audio",
];

const featureCards = [
    {
        title: "Real-Time Sync Engine",
        description: "BeatLoom keeps every connected speaker aligned so the room feels like one system, not scattered devices.",
        stat: "42ms avg",
        icon: Waves,
        className: "md:col-span-2 bg-[#14110f]",
    },
    {
        title: "Instant Room Join",
        description: "Hosts can bring new listeners in with a room code, making shared playback simple and fast.",
        stat: "491 002",
        icon: KeyRound,
        className: "bg-[#171717]",
    },
    {
        title: "Flexible Listening Modes",
        description: "Run private sessions, shared rooms, or event-based listening flows depending on the space and crowd.",
        stat: "3 modes",
        icon: SlidersHorizontal,
        className: "bg-[#111111]",
    },
    {
        title: "Premium Audio Experience",
        description: "Designed to feel clean, immersive, and dependable whether the session is casual or full-scale.",
        stat: "24-bit feel",
        icon: Headphones,
        className: "md:col-span-2 bg-[#151311]",
    },
];

export default function ProductShowcase() {
    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);
    const phoneX = useSpring(pointerX, { stiffness: 90, damping: 18 });
    const phoneY = useSpring(pointerY, { stiffness: 90, damping: 18 });
    const tabletX = useSpring(pointerX, { stiffness: 70, damping: 20 });
    const tabletY = useSpring(pointerY, { stiffness: 70, damping: 20 });
    const desktopX = useSpring(pointerX, { stiffness: 55, damping: 22 });
    const desktopY = useSpring(pointerY, { stiffness: 55, damping: 22 });

    useEffect(() => {
        pointerX.set(0);
        pointerY.set(0);
    }, [pointerX, pointerY]);

    const handleVisualizerMove = (event) => {
        const { currentTarget, clientX, clientY } = event;
        const rect = currentTarget.getBoundingClientRect();
        const x = (clientX - rect.left - rect.width / 2) / rect.width;
        const y = (clientY - rect.top - rect.height / 2) / rect.height;

        pointerX.set(x * 28);
        pointerY.set(y * 24);
    };

    const handleVisualizerLeave = () => {
        pointerX.set(0);
        pointerY.set(0);
    };

    return (
        <section className="relative overflow-hidden border-t border-white/5 bg-[#070707] px-4 py-16 md:px-10 md:py-24 lg:px-16">
            <div className="pointer-events-none absolute inset-0 opacity-30">
                <div className="absolute left-[-8rem] top-20 h-72 w-72 rounded-full bg-[#ef4444]/10 blur-3xl"></div>
                <div className="absolute right-[-8rem] top-10 h-96 w-96 rounded-full bg-[#E8E3D9]/6 blur-3xl"></div>
                <div
                    className="absolute inset-0 opacity-20"
                    style={{
                        backgroundImage: "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)",
                        backgroundSize: "22px 22px",
                    }}
                ></div>
            </div>

            <div className="relative z-10 mx-auto max-w-7xl">
                <div className="mb-12 md:mb-16 grid items-center gap-10 md:gap-14 lg:grid-cols-[1.05fr_0.95fr]">
                    <div className="max-w-2xl">
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[11px] uppercase tracking-[0.25em] text-[#E8E3D9]/70">
                            <Radio size={14} className="text-[#ef4444]" />
                            Multi-Device Audio Synchronization
                        </div>

                        <h2 className="font-shrikhand text-4xl leading-none text-[#E8E3D9] sm:text-5xl md:text-7xl">
                            BeatLoom turns
                            <span className="mt-2 block text-[#ef4444]">multiple devices into one shared soundstage.</span>
                        </h2>

                        <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/85 md:text-xl">
                            BeatLoom is built for synchronized listening across phones, tablets, laptops, and connected
                            speakers. It helps groups stay locked to the same moment in the music, so shared playback
                            feels intentional, immersive, and easy to control.
                        </p>

                        <div className="mt-10 flex flex-wrap gap-4">
                            <button className="inline-flex items-center gap-2 rounded-full bg-[#E8E3D9] px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.18em] text-[#111111] transition-transform hover:scale-[1.02]">
                                Start Listening
                                <ArrowRight size={16} />
                            </button>
                            <button className="rounded-full border border-white/15 px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.18em] text-[#E8E3D9] transition-colors hover:border-white/30 hover:bg-white/5">
                                Join A Room
                            </button>
                        </div>

                        <ul className="mt-10 space-y-4">
                            {highlights.map((item) => (
                                <li key={item} className="flex items-start gap-4 text-white/80">
                                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#ef4444]/30 bg-[#ef4444]/10 text-[#ef4444]">
                                        <Check size={14} />
                                    </span>
                                    <span className="text-base leading-relaxed md:text-lg font-medium">{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Device visualizer â€” hidden on mobile, shown md+ */}
                    <div
                        className="hidden md:flex relative min-h-[520px] items-center justify-center"
                        onMouseMove={handleVisualizerMove}
                        onMouseLeave={handleVisualizerLeave}
                    >
                        <motion.div
                            className="absolute h-72 w-72 rounded-full bg-[#ef4444]/12 blur-[110px]"
                            animate={{
                                scale: [1, 1.05, 1],
                                opacity: [0.4, 0.65, 0.4],
                            }}
                            transition={{
                                duration: 6,
                                repeat: Infinity,
                                ease: "easeInOut",
                            }}
                        ></motion.div>

                        <motion.div
                            className="absolute left-[6%] top-[10%] h-[260px] w-[72%] rounded-[2rem] border border-white/10 bg-[#191614]/80 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-md"
                            initial={{ opacity: 0, y: 30, rotate: -2 }}
                            whileInView={{ opacity: 1, y: 0, rotate: -1 }}
                            viewport={{ once: true, amount: 0.35 }}
                            style={{ x: desktopX, y: desktopY }}
                            whileHover={{ scale: 1.01 }}
                            transition={{
                                opacity: { duration: 0.7 },
                                y: { duration: 0.7 },
                                rotate: { duration: 0.7 },
                                scale: { duration: 0.25 },
                            }}
                        >
                            <div className="flex h-full flex-col rounded-[1.5rem] border border-white/5 bg-[#0F0F0F] p-5">
                                <div className="flex items-center justify-between border-b border-white/6 pb-4">
                                    <div>
                                        <p className="text-xs uppercase tracking-[0.3em] text-white/35">BeatLoom Host</p>
                                        <p className="mt-2 text-lg font-medium text-[#E8E3D9]">Main Listening Room</p>
                                    </div>
                                    <div className="rounded-full border border-[#ef4444]/20 bg-[#ef4444]/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-[#ef4444]">
                                        Live
                                    </div>
                                </div>
                                <div className="mt-5 grid flex-1 grid-cols-12 gap-3">
                                    <div className="col-span-8 rounded-2xl bg-gradient-to-br from-[#1D1815] to-[#0F0F0F] p-4">
                                        <div className="flex h-full items-end gap-2">
                                            {[28, 54, 38, 72, 44, 80, 34, 58].map((height, index) => (
                                                <motion.span
                                                    key={index}
                                                    className="w-full rounded-full bg-gradient-to-t from-[#ef4444] to-[#E8E3D9]/70"
                                                    style={{ height: `${height}%` }}
                                                    animate={{
                                                        opacity: [0.55, 1, 0.65],
                                                        scaleY: [0.94, 1.08, 0.96],
                                                    }}
                                                    transition={{
                                                        duration: 1.25 + index * 0.08,
                                                        repeat: Infinity,
                                                        repeatType: "mirror",
                                                        ease: "easeInOut",
                                                        delay: index * 0.05,
                                                    }}
                                                ></motion.span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="col-span-4 flex flex-col gap-3">
                                        <div className="rounded-2xl border border-white/6 bg-white/[0.03] p-3">
                                            <p className="text-[10px] uppercase tracking-[0.24em] text-white/35">Connected</p>
                                            <p className="mt-2 text-2xl font-semibold text-[#E8E3D9]">128</p>
                                        </div>
                                        <div className="flex-1 rounded-2xl border border-white/6 bg-white/[0.03] p-3">
                                            <p className="text-[10px] uppercase tracking-[0.24em] text-white/35">Sync Health</p>
                                            <div className="mt-4 space-y-2">
                                                <div className="h-2 rounded-full bg-white/10">
                                                    <div className="h-full w-[84%] rounded-full bg-[#ef4444]"></div>
                                                </div>
                                                <div className="h-2 rounded-full bg-white/10">
                                                    <div className="h-full w-[68%] rounded-full bg-[#E8E3D9]/75"></div>
                                                </div>
                                                <div className="h-2 rounded-full bg-white/10">
                                                    <div className="h-full w-[92%] rounded-full bg-[#ef4444]/75"></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>

                        <motion.div
                            className="absolute bottom-[18%] left-[2%] h-[220px] w-[42%] rounded-[2rem] border border-white/10 bg-[#171412]/85 p-4 backdrop-blur-md"
                            initial={{ opacity: 0, x: -30, y: 24, rotate: -8 }}
                            whileInView={{ opacity: 1, x: 0, y: 0, rotate: -4 }}
                            viewport={{ once: true, amount: 0.35 }}
                            style={{ x: tabletX, y: tabletY }}
                            whileHover={{ scale: 1.015 }}
                            transition={{
                                opacity: { duration: 0.7, delay: 0.15 },
                                x: { duration: 0.7, delay: 0.15 },
                                y: { duration: 0.7, delay: 0.15 },
                                rotate: { duration: 0.7, delay: 0.15 },
                                scale: { duration: 0.25 },
                            }}
                        >
                            <div className="flex h-full flex-col rounded-[1.5rem] bg-[#0E0E0E] p-4">
                                <p className="text-[10px] uppercase tracking-[0.28em] text-white/35">Room Controls</p>
                                <div className="mt-4 flex flex-1 flex-col justify-between rounded-[1.25rem] border border-white/6 bg-gradient-to-br from-[#1B1714] to-[#101010] p-4">
                                    <div className="flex items-center justify-between text-[#E8E3D9]">
                                        <span className="text-sm font-medium">Group Session</span>
                                        <Waves size={18} className="text-[#ef4444]" />
                                    </div>
                                    <div className="space-y-2">
                                        <div className="h-2 rounded-full bg-white/10">
                                            <div className="h-full w-[76%] rounded-full bg-[#E8E3D9]"></div>
                                        </div>
                                        <div className="h-2 rounded-full bg-white/10">
                                            <div className="h-full w-[58%] rounded-full bg-[#ef4444]"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>

                        <motion.div
                            className="absolute bottom-0 right-[5%] z-10 h-[320px] w-[36%] rounded-[2.75rem] border-[3px] border-white/10 bg-[#151210]/90 p-3 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-md"
                            initial={{ opacity: 0, x: 32, y: 30, rotate: 9 }}
                            whileInView={{ opacity: 1, x: 0, y: 0, rotate: 5 }}
                            viewport={{ once: true, amount: 0.35 }}
                            style={{ x: phoneX, y: phoneY }}
                            whileHover={{ scale: 1.02 }}
                            transition={{
                                opacity: { duration: 0.75, delay: 0.25 },
                                x: { duration: 0.75, delay: 0.25 },
                                y: { duration: 0.75, delay: 0.25 },
                                rotate: { duration: 0.75, delay: 0.25 },
                                scale: { duration: 0.25 },
                            }}
                        >
                            <div className="flex h-full flex-col justify-between rounded-[2.2rem] bg-[#0B0B0B] px-4 py-6">
                                <div className="mx-auto h-1.5 w-16 rounded-full bg-white/10"></div>
                                <div className="space-y-5">
                                    <motion.div
                                        className="aspect-square rounded-[1.8rem] bg-gradient-to-br from-[#ef4444] via-[#B74232] to-[#2A1C18] p-[1px]"
                                        animate={{
                                            boxShadow: [
                                                "0 0 0 rgba(30,215,96,0.0)",
                                                "0 0 22px rgba(30,215,96,0.18)",
                                                "0 0 0 rgba(30,215,96,0.0)",
                                            ],
                                        }}
                                        transition={{
                                            duration: 3.6,
                                            repeat: Infinity,
                                            ease: "easeInOut",
                                        }}
                                    >
                                        <div className="flex h-full items-center justify-center rounded-[1.7rem] bg-[#121212]">
                                            <Headphones size={36} className="text-[#E8E3D9]" />
                                        </div>
                                    </motion.div>
                                    <div className="space-y-1 text-center w-full overflow-hidden">
                                        <p className="text-[10px] md:text-sm uppercase tracking-[0.24em] text-white/35">Now Playing</p>
                                        <p className="font-shrikhand text-xl md:text-3xl leading-tight text-[#E8E3D9] break-words">BeatLoom Room</p>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div className="h-2 rounded-full bg-white/10">
                                        <div className="h-full w-[64%] rounded-full bg-gradient-to-r from-[#ef4444] to-[#E8E3D9]"></div>
                                    </div>
                                    <div className="flex items-center justify-center gap-6 text-[#E8E3D9]">
                                        <span className="h-8 w-8 rounded-full border border-white/10 bg-white/5"></span>
                                        <motion.span
                                            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ef4444] text-black shadow-lg shadow-[#ef4444]/20"
                                            animate={{
                                                scale: [1, 1.06, 1],
                                                boxShadow: [
                                                    "0 0 0 rgba(30,215,96,0.12)",
                                                    "0 0 22px rgba(30,215,96,0.34)",
                                                    "0 0 0 rgba(30,215,96,0.12)",
                                                ],
                                            }}
                                            transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                ease: "easeInOut",
                                            }}
                                        ></motion.span>
                                        <span className="h-8 w-8 rounded-full border border-white/10 bg-white/5"></span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>

                    {/* Mobile stats â€” shown only on small screens */}
                    <div className="flex md:hidden gap-3 flex-wrap mt-2 mb-2">
                        <div className="bg-[#14110f] border border-white/8 rounded-2xl p-5 flex-1 min-w-[130px] text-center">
                            <p className="text-[#ef4444] text-3xl font-bold">42ms</p>
                            <p className="text-white/50 text-xs mt-1 uppercase tracking-widest">Avg Latency</p>
                        </div>
                        <div className="bg-[#14110f] border border-white/8 rounded-2xl p-5 flex-1 min-w-[130px] text-center">
                            <p className="text-[#ef4444] text-3xl font-bold">128+</p>
                            <p className="text-white/50 text-xs mt-1 uppercase tracking-widest">Listeners / Room</p>
                        </div>
                        <div className="bg-[#14110f] border border-white/8 rounded-2xl p-5 flex-1 min-w-[130px] text-center">
                            <p className="text-[#ef4444] text-3xl font-bold">3</p>
                            <p className="text-white/50 text-xs mt-1 uppercase tracking-widest">Listen Modes</p>
                        </div>
                    </div>
                </div>

                <div className="grid gap-4 sm:gap-5 sm:grid-cols-2 md:grid-cols-3">
                    {featureCards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <div
                                key={card.title}
                                className={`rounded-[2rem] border border-white/8 p-7 transition-colors hover:border-white/15 ${card.className}`}
                            >
                                <div className="mb-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-[#ef4444]">
                                    <Icon size={22} />
                                </div>
                                <p className="text-[11px] uppercase tracking-[0.3em] text-white/50">{card.stat}</p>
                                <h3 className="mt-4 text-2xl font-semibold text-[#E8E3D9]">{card.title}</h3>
                                <p className="mt-3 max-w-md leading-relaxed text-white/80">{card.description}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

