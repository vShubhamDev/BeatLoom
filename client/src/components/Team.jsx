"use client";
import Image from "next/image";

import {
    motion,
    AnimatePresence,
    useInView
}

    from "framer-motion";

import {
    useState,
    useEffect,
    useRef
}

    from "react";

export default function Team() {
    const [phase,
        setPhase] = useState("idle"); // "idle", "words", "final"
    const [wordIndex,
        setWordIndex] = useState(0);
    const sectionRef = useRef(null);

    // Trigger when 30% of the section is visible
    const isInView = useInView(sectionRef, {
        amount: 0.3
    }

    );

    const words = ["Every",
        "device",
        "joins",
        "one",
        "shared",
        "listening",
        "moment."];

    // Trigger animation when scrolling into view
    useEffect(() => {
        if (isInView) {

            // Only start if we are currently idle
            if (phase === "idle") {
                const timer = setTimeout(() => {
                    setPhase("words");
                }

                    , 600);
                return () => clearTimeout(timer);
            }
        }

        else {

            // Reset when scrolling out of view so it can play again
            const timer = setTimeout(() => {
                setPhase("idle");
                setWordIndex(0);
            }

                , 0);
            return () => clearTimeout(timer);
        }
    }

        , [isInView, phase]);

    // Reset animation when hash changes to #team
    useEffect(() => {
        const handleHashChange = () => {
            if (window.location.hash === '#team') {
                // Force reset
                setPhase("idle");
                setWordIndex(0);

                // Start animation after scroll finishes
                setTimeout(() => {
                    setPhase("words");
                }

                    , 800);
            }
        }

            ;

        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }

        , []);

    useEffect(() => {
        if (phase === "words") {
            if (wordIndex < words.length) {
                const timer = setTimeout(() => {
                    setWordIndex(prev => prev + 1);
                }

                    , 1200); // Increased from 800ms to 1200ms per word
                return () => clearTimeout(timer);
            }

            else {
                const timer = setTimeout(() => {
                    setPhase("final");
                }

                    , 1000); // Increased delay before showing final layout
                return () => clearTimeout(timer);
            }
        }
    }

        , [phase, wordIndex, words.length]);

    return (<section ref={
        sectionRef
    }

        id="team" className="min-h-screen py-32 px-6 bg-[#111111] border-t border-white/5 relative overflow-hidden flex items-center justify-center"> {
            /* Dotted background pattern */
        }

        <div className="absolute inset-0 opacity-20" style={
            {
                backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '24px 24px'
            }
        }

        ></div> <div className="max-w-7xl mx-auto relative z-10 w-full flex items-center justify-center min-h-125"> <AnimatePresence mode="wait"> {
            phase === "words" && wordIndex < words.length && (<motion.div key={
                wordIndex
            }

                initial={
                    {
                        opacity: 0, scale: 0.9
                    }
                }

                animate={
                    {
                        opacity: 1, scale: 1
                    }
                }

                exit={
                    {
                        opacity: 0, scale: 1.1
                    }
                }

                transition={
                    {
                        duration: 0.6, ease: "easeInOut"
                    }
                }

                // Smooth fade without blur
                className="absolute inset-0 flex items-center justify-center"

            > <h2 className={
                `font-shrikhand text-6xl md:text-8xl lg:text-[10rem] ${wordIndex === 6 ? "text-[#c93b2b]" : "text-[#e8e3d9]"
                }`
            }

            > {
                        words[wordIndex]
                    }

                </h2> </motion.div>)
        }

            {
                phase === "final" && (<motion.div key="final"

                    initial={
                        {
                            opacity: 0, y: 50
                        }
                    }

                    animate={
                        {
                            opacity: 1, y: 0
                        }
                    }

                    transition={
                        {
                            duration: 1.2, ease: "easeOut"
                        }
                    }

                    // Slower final reveal
                    className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center w-full"

                > {
                        /* Left Side: Text */
                    }

                    <div> <div className="font-shrikhand text-5xl md:text-6xl lg:text-7xl leading-tight mb-8"> <div className="block text-[#e8e3d9]"> Every device joins </div> <div className="block"> <span className="text-[#e8e3d9]">one shared </span> <span className="text-[#c93b2b]">moment.</span> </div> </div> <div className="space-y-6 text-gray-400 text-lg font-light max-w-xl"> <p> BeatLoom keeps playback aligned across <strong className="text-white font-medium">phones</strong>, <strong className="text-white font-medium">tablets</strong>, <strong className="text-white font-medium">laptops</strong>, and connected speakers. </p> <p> Hosts control the room once, listeners join quickly, and the entire session stays synchronized so music feels unified instead of fragmented. </p> </div> </div> {
                        /* Right Side: Diagram */
                    }

                    <div className="relative h-100 md:h-125 flex items-center justify-center w-full overflow-visible"> <div className="relative w-full max-w-125 h-75 md:h-100 scale-75 md:scale-100 origin-center"> {
                        /* Dashed Lines */
                    }

                        <svg className="absolute inset-0 w-full h-full" style={
                            {
                                zIndex: 0
                            }
                        }

                        > <path d="M 100 100 L 250 300 L 400 100"
                            fill="none"
                            stroke="#555"
                            strokeWidth="2"
                            strokeDasharray="6 6"

                            /> </svg> {
                            /* Node 1: Somesh */
                        }

                        <div className="absolute top-25 left-25 flex flex-col items-center transform -translate-x-1/2 -translate-y-1/2 z-10"> <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-[#333] overflow-hidden mb-4 bg-zinc-800 shadow-xl"> <Image src="https://picsum.photos/seed/somesh/300/300"
                            alt="Host device"

                            width={
                                128
                            }

                            height={
                                128
                            }

                            className="object-cover w-full h-full"

                        /> </div> <span className="text-white font-medium tracking-wide text-base md:text-lg">Host</span> </div> {
                            /* Node 2: Team Pill */
                        }

                        <div className="absolute top-75 left-62.5 transform -translate-x-1/2 -translate-y-1/2 z-10"> <div className="bg-[#c93b2b] text-white font-shrikhand text-3xl md:text-4xl px-8 py-4 md:px-12 md:py-5 rounded-full shadow-2xl hover:scale-105 transition-transform cursor-pointer"> Sync </div> </div> {
                            /* Node 3: Shubham */
                        }

                        <div className="absolute top-25 left-100 flex flex-col items-center transform -translate-x-1/2 -translate-y-1/2 z-10"> <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-[#333] overflow-hidden mb-4 bg-zinc-800 shadow-xl"> <Image src="/shubham.jpg"
                            alt="Listener device"

                            width={
                                128
                            }

                            height={
                                128
                            }

                            className="object-cover w-full h-full"
                        /> </div> <span className="text-white font-medium tracking-wide text-base md:text-lg">Listener</span> </div> </div> </div> </motion.div>)
            }

        </AnimatePresence> </div> </section>);
}
