"use client";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";

const faqs = [
    {
        id: "01",
        question: "How does BeatLoom keep multiple devices in sync?",
        answer: "BeatLoom is designed to coordinate playback timing across connected devices so the room hears the same moment together. It continuously manages timing offsets to keep the session feeling tight and unified.",
    },
    {
        id: "02",
        question: "What devices can join a listening room?",
        answer: "Listeners can join from common personal devices like phones, tablets, and laptops, making it easy to bring a group together without specialized hardware or a complicated setup flow.",
    },
    {
        id: "03",
        question: "Is BeatLoom only for parties and events?",
        answer: "No. BeatLoom works anywhere shared listening matters, including homes, creative spaces, pop-ups, cafÃ©s, private sessions, and social gatherings where everyone should hear the same track together.",
    },
    {
        id: "04",
        question: "How do new listeners join a session?",
        answer: "Hosts can share a simple room code so people can join quickly. The goal is low friction: open the room, join the session, and start listening without unnecessary steps.",
    },
    {
        id: "05",
        question: "Does BeatLoom support host-controlled listening?",
        answer: "Yes. A host can manage the room while connected listeners follow the shared session, which makes BeatLoom well suited for coordinated playback experiences.",
    },
    {
        id: "06",
        question: "Is the experience meant to feel technical?",
        answer: "Not at all. BeatLoom is meant to feel simple on the surface, even though synchronization underneath is complex. The product experience focuses on clarity, speed, and immersion.",
    },
];

export default function FAQ() {
    const [openId, setOpenId] = useState("01");

    const toggleFaq = (id) => {
        setOpenId(openId === id ? null : id);
    };

    return (
        <section id="faq" className="py-16 md:py-24 px-5 md:px-12 lg:px-24 bg-[#0a0a0a] relative overflow-hidden">
            {/* Subtle dot pattern background */}
            <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                    backgroundImage: 'radial-gradient(#333 1px, transparent 1px)',
                    backgroundSize: '24px 24px'
                }}
            ></div>

            <div className="max-w-5xl mx-auto relative z-10">
                {/* Header */}
                <div className="flex flex-col items-center text-center mb-16">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 text-xs tracking-widest text-white/70 uppercase mb-8 font-mono">
                        <span className="text-white/50">?</span> QUESTIONS? WE HAVE ANSWERS
                    </div>

                    <h2 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight text-[#EAE5D9] font-shrikhand">
                        Everything you <span className="text-[#ef4444] italic">need to</span><br />
                        <span className="text-[#ef4444] italic">know.</span>
                    </h2>
                </div>

                {/* FAQ Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                    {faqs.map((faq, index) => {
                        const isOpen = openId === faq.id;
                        const isFirst = index === 0;

                        return (
                            <div
                                key={faq.id}
                                className={`
                  ${isFirst ? 'md:col-span-2' : 'col-span-1'}
                  rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden
                  ${isOpen
                                        ? 'border-[#ef4444]/50 bg-[#1A1514]'
                                        : 'border-white/10 bg-[#161616] hover:border-white/20 hover:bg-[#1A1A1A]'
                                    }
                `}
                                onClick={() => toggleFaq(faq.id)}
                            >
                                <div className="p-6 md:p-8">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex gap-4 md:gap-6">
                                            <span className={`text-sm font-mono mt-1 ${isOpen ? 'text-[#ef4444]' : 'text-white/40'}`}>
                                                {faq.id}
                                            </span>
                                            <h3 className={`text-xl md:text-2xl font-bold italic ${isOpen ? 'text-white' : 'text-[#EAE5D9]'}`}>
                                                {faq.question}
                                            </h3>
                                        </div>

                                        <button
                                            className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${isOpen ? 'bg-[#ef4444] text-black' : 'border border-white/20 text-white/60'
                                                }`}
                                        >
                                            {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                                        </button>
                                    </div>

                                    <div
                                        className={`grid transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100 mt-6' : 'grid-rows-[0fr] opacity-0'
                                            }`}
                                    >
                                        <div className="overflow-hidden">
                                            <p className="text-white/60 leading-relaxed pl-10 md:pl-12">
                                                {faq.answer}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

