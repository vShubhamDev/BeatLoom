"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Button } from "./button";
import { Disc2, Lock, Plus, X } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";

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
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [showJoinInput, setShowJoinInput] = useState(false);
    const [roomCode, setRoomCode] = useState("");
    const router = useRouter();

    useEffect(() => {
        const token = localStorage.getItem("token");
        setIsLoggedIn(!!token);
    }, []);

    const handleJoin = (e) => {
        e?.preventDefault();
        const trimmedCode = roomCode.trim();
        if (!trimmedCode) {
            toast.error("Enter a valid room code");
            return;
        }
        router.push(`/room/${encodeURIComponent(trimmedCode)}`);
    };

    const handleCreateClick = () => {
        if (isLoggedIn) {
            router.push("/dashboard");
        } else {
            toast.error("Login required to create rooms", {
                icon: 'ðŸ”’',
                style: {
                    borderRadius: '12px',
                    background: '#14120f',
                    color: '#E8E3D9',
                    border: '1px solid rgba(255,255,255,0.1)'
                },
            });
            // Redirect to login page for guests
            router.push("/login");
        }
    };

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

                    <div className="flex flex-col items-center justify-center gap-6 mt-12 w-full max-w-lg mx-auto">
                        <AnimatePresence mode="wait">
                            {!showJoinInput ? (
                                <motion.div
                                    key="actions"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center"
                                >
                                    <div
                                        className="inline-block group relative bg-gradient-to-b from-white/10 to-black/10 p-px rounded-2xl backdrop-blur-lg
                                        overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 w-full sm:w-auto"
                                    >
                                        <Button
                                            onClick={() => setShowJoinInput(true)}
                                            variant="ghost"
                                            className="w-full rounded-[1.15rem] px-8 py-7 text-lg font-bold backdrop-blur-md
                                            bg-white/95 hover:bg-white/100 dark:bg-black/95 dark:hover:bg-black/100
                                            text-black dark:text-white transition-all duration-300
                                            group-hover:-translate-y-0.5 border border-black/10 dark:border-white/10
                                            hover:shadow-md dark:hover:shadow-neutral-800/50 flex gap-3 items-center"
                                        >
                                            <Disc2 className="w-5 h-5 opacity-70 group-hover:opacity-100 group-hover:rotate-180 transition-all duration-500" />
                                            {actionLabel}
                                        </Button>
                                    </div>

                                    <div
                                        className="inline-block group relative bg-gradient-to-b from-white/5 to-black/5 p-px rounded-2xl backdrop-blur-lg
                                        overflow-hidden w-full sm:w-auto"
                                    >
                                        <Button
                                            onClick={handleCreateClick}
                                            variant="ghost"
                                            className={`w-full rounded-[1.15rem] px-8 py-7 text-lg font-bold backdrop-blur-md transition-all duration-300 border flex gap-3 items-center ${
                                                isLoggedIn 
                                                ? "bg-white/5 hover:bg-white/10 text-white border-white/20" 
                                                : "bg-white/5 hover:bg-white/10 text-white/40 border-white/10 cursor-pointer grayscale"
                                            }`}
                                        >
                                            {isLoggedIn ? <Plus className="w-5 h-5" /> : <Lock className="w-4 h-4 opacity-50" />}
                                            Create Room
                                        </Button>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="input"
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="flex flex-col sm:flex-row items-center gap-3 p-3 bg-black/40 border border-white/10 rounded-[2rem] backdrop-blur-2xl w-full"
                                >
                                    <div className="flex-1 relative w-full">
                                        <input 
                                            autoFocus
                                            type="text"
                                            placeholder="Room Code..."
                                            value={roomCode}
                                            onChange={(e) => setRoomCode(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                                            className="w-full bg-transparent border-none outline-none px-6 py-3 text-white placeholder:text-white/20 font-bold text-xl"
                                        />
                                    </div>
                                    <div className="flex items-center gap-2 w-full sm:w-auto">
                                        <button
                                            onClick={() => setShowJoinInput(false)}
                                            className="p-3 text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-all"
                                        >
                                            <X size={20} />
                                        </button>
                                        <Button
                                            onClick={handleJoin}
                                            className="flex-1 sm:flex-none bg-[#ef4444] hover:bg-[#1db954] text-black font-black rounded-2xl px-8 py-6 text-sm uppercase tracking-widest shadow-[0_0_20px_rgba(30,215,96,0.3)]"
                                        >
                                            Join Now
                                        </Button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
