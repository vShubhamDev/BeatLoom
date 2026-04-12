import Image from "next/image";
import { data } from "../data/content";

export default function Projects() {
    return (
        <section id="campaigns" className="py-32 px-6 bg-[#0a0a0a] border-t border-white/5">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-end mb-24 gap-8">
                    <h2 className="font-shrikhand text-6xl md:text-8xl">Selected<br />Works</h2>
                    <p className="text-gray-400 max-w-sm text-lg font-light">A collection of our visionary campaigns designed for measurable impact.</p>
                </div>

                <div className="space-y-40">
                    {data.campaigns.map((campaign, cIdx) => (
                        <div key={cIdx} className="relative">
                            <div className="sticky top-24 z-20 flex items-center gap-6 mb-12 mix-blend-difference">
                                <span className="font-shrikhand text-5xl md:text-7xl text-white">0{cIdx + 1}</span>
                                <div className="h-px bg-white flex-1"></div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-16">
                                {campaign.creatives.map((creative, crIdx) => (
                                    <div key={crIdx} className={`group cursor-pointer ${crIdx % 2 !== 0 ? 'md:mt-24' : ''}`}>
                                        <div className="relative aspect-[4/5] mb-8 overflow-hidden bg-zinc-900 rounded-xl">
                                            <Image
                                                src={`https://picsum.photos/seed/${creative.versions?.[0]?.fileName || 'placeholder'}/800/1000`}
                                                alt={creative.title}
                                                fill
                                                className="object-cover transition-all duration-1000 group-hover:scale-105 grayscale contrast-125 group-hover:grayscale-0"
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-500"></div>

                                            {/* Hover Reveal Content */}
                                            <div className="absolute bottom-0 left-0 w-full p-8 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                                                <div className="inline-block px-3 py-1 bg-white text-black text-xs uppercase tracking-widest font-bold mb-3">
                                                    View Project
                                                </div>
                                            </div>
                                        </div>
                                        <h3 className="text-2xl md:text-3xl font-shrikhand leading-snug group-hover:text-gray-300 transition-colors">
                                            {creative.title}
                                        </h3>
                                        <div className="flex items-center gap-4 mt-4">
                                            <div className="h-px bg-white/20 w-12 group-hover:w-24 transition-all duration-500"></div>
                                            <p className="text-xs text-gray-500 font-mono uppercase tracking-wider">
                                                {creative.versions?.[0]?.fileName ? 'Asset Attached' : 'Concept'}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
