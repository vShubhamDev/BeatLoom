"use client";

import { motion } from "framer-motion";
import { Button } from "./button";
import { Disc2 } from "lucide-react";
import Link from "next/link";

function FloatingPaths({ position }) {
    const paths = Array.from({ length: 36 }, (_, i) => ({
        id: i,
        d: `M-${380 - i * 5 * position} -${189 + i * 6}C-${380 - i * 5 * position
            } -${189 + i * 6} -${312 - i * 5 * position} ${216 - i * 6} ${152 - i * 5 * position
            } ${343 - i * 6}C${616 - i * 5 * position} ${470 - i * 6} ${684 - i * 5 * position
            } ${875 - i * 6} ${684 - i * 5 * position} ${875 - i * 6}`,
        color: `rgba(15,23,42,${0.1 + i * 0.03})`,
        width: 0.5 + i * 0.03,
    }));

    return (
        <div className="absolute inset-0 pointer-events-none">
            <svg
                className="w-full h-full text-slate-950 dark:text-white"
                viewBox="0 0 696 316"
                fill="none"
            >
                <title>Background Paths</title>
                {paths.map((path) => (
                    <motion.path
                        key={path.id}
                        d={path.d}
                        stroke="currentColor"
                        strokeWidth={path.width}
                        strokeOpacity={0.1 + path.id * 0.03}
                        initial={{ pathLength: 0.3, opacity: 0.6 }}
                        animate={{
                            pathLength: 1,
                            opacity: [0.3, 0.6, 0.3],
                            pathOffset: [0, 1, 0],
                        }}
                        transition={{
                            duration: 20 + Math.random() * 10,
                            repeat: Number.POSITIVE_INFINITY,
                            ease: "linear",
                        }}
                    />
                ))}
            </svg>
        </div>
    );
}

export function BackgroundPaths({
    title = "Background Paths",
    subtitle = "",
    actionLabel = "Discover Excellence"
}) {
    const words = title.split(" ");

    return (
        <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-white dark:bg-[#050505]">
            <div className="absolute inset-0 z-0">
                {/* Note: In a real project using remote unconfigured hosts, the image domain must be set up in next.config.mjs */}
                <img
                    src="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=1920&auto=format&fit=crop"
                    alt="Hero Background"
                    className="object-cover w-full h-full opacity-10 grayscale contrast-150"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/80 to-black/100"></div>
            </div>

            <div className="absolute inset-0 mix-blend-screen opacity-40">
                <FloatingPaths position={1} />
                <FloatingPaths position={-1} />
            </div>

            <div className="relative z-10 container mx-auto px-4 md:px-6 text-center">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 2 }}
                    className="max-w-4xl mx-auto"
                >
                    {subtitle && (
                        <div className="inline-block mb-4 sm:mb-6 px-3 sm:px-4 py-1.5 border border-white/20 rounded-full text-[9px] sm:text-xs uppercase tracking-[0.25em] sm:tracking-[0.3em] text-white/70 backdrop-blur-sm">
                            {subtitle}
                        </div>
                    )}

                    <h1 className="text-4xl sm:text-6xl md:text-8xl font-bold mb-6 sm:mb-8 tracking-tighter px-2">
                        {words.map((word, wordIndex) => (
                            <span
                                key={wordIndex}
                                className="inline-block mr-4 last:mr-0 font-shrikhand"
                            >
                                {word.split("").map((letter, letterIndex) => (
                                    <motion.span
                                        key={`${wordIndex}-${letterIndex}`}
                                        initial={{ y: 100, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        transition={{
                                            delay:
                                                wordIndex * 0.1 +
                                                letterIndex * 0.03,
                                            type: "spring",
                                            stiffness: 150,
                                            damping: 25,
                                        }}
                                        className="inline-block text-transparent bg-clip-text
                                        bg-gradient-to-b from-neutral-900 to-neutral-700/80
                                        dark:from-white dark:via-gray-200 dark:to-gray-600 drop-shadow-2xl"
                                    >
                                        {letter}
                                    </motion.span>
                                ))}
                            </span>
                        ))}
                    </h1>

                    <div
                        className="inline-block group relative bg-gradient-to-b from-black/10 to-white/10
                        dark:from-white/10 dark:to-black/10 p-px rounded-2xl backdrop-blur-lg
                        overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300"
                    >
                        <Link href="/dashboard">
                            <Button
                                variant="ghost"
                                className="rounded-[1.15rem] px-6 py-4 sm:px-8 sm:py-6 text-base sm:text-lg font-semibold backdrop-blur-md
                                bg-white/95 hover:bg-white/100 dark:bg-black/95 dark:hover:bg-black/100
                                text-black dark:text-white transition-all duration-300
                                group-hover:-translate-y-0.5 border border-black/10 dark:border-white/10
                                hover:shadow-md dark:hover:shadow-neutral-800/50 flex gap-2 items-center"
                            >
                                <Disc2 className="w-5 h-5 opacity-70 group-hover:opacity-100 group-hover:rotate-180 transition-all duration-500" />
                                <span className="opacity-90 group-hover:opacity-100 transition-opacity">
                                    {actionLabel}
                                </span>
                                <span
                                    className="ml-2 opacity-70 group-hover:opacity-100 group-hover:translate-x-1.5
                                    transition-all duration-300"
                                >
                                    →
                                </span>
                            </Button>
                        </Link>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
