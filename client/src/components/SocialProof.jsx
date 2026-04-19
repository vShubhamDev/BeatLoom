import React from "react";
import { Users, Disc, Radio } from "lucide-react";

export default function SocialProof() {
    return (
        <section className="py-20 border-y border-white/5 bg-[#050505] overflow-hidden">
            <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-col items-center">
                <div className="flex flex-col items-center gap-10 w-full">
                    <div className="text-center space-y-3">
                        <p className="text-xs uppercase tracking-[0.4em] text-white/40 mb-2">Social Proof</p>
                        <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white/90">
                           Used by over <span className="text-[#1ed760]">12,000+</span> creators
                        </h2>
                        <p className="max-w-xl mx-auto text-white/50 font-light">
                            From bedroom DJs to large-scale events, BeatLoom is the world standard for multi-device audio sync.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-12 opacity-50 grayscale hover:grayscale-0 transition-all duration-500 items-center justify-items-center w-full max-w-4xl">
                         {/* Conceptual Logos */}
                         <div className="flex items-center gap-2 group cursor-default">
                             <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/10 group-hover:bg-[#1ed760] transition-colors"><Disc size={18} /></div>
                             <span className="font-bold tracking-tighter text-xl">SoundCloud</span>
                         </div>
                         <div className="flex items-center gap-2 group cursor-default">
                             <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/10 group-hover:bg-[#1ed760] transition-colors"><Radio size={18} /></div>
                             <span className="font-bold tracking-tighter text-xl">DaftLoom</span>
                         </div>
                         <div className="flex items-center gap-2 group cursor-default">
                             <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/10 group-hover:bg-[#1ed760] transition-colors"><Users size={18} /></div>
                             <span className="font-bold tracking-tighter text-xl">MixHub</span>
                         </div>
                         <div className="flex items-center gap-2 group cursor-default">
                             <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/10 group-hover:bg-[#1ed760] transition-colors"><Disc size={18} /></div>
                             <span className="font-bold tracking-tighter text-xl">BeatPortal</span>
                         </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
