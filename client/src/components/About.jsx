import { data } from "../data/content";

export default function About() {
    return (
        <section id="about" className="py-16 md:py-32 px-5 md:px-6 relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-[500px] bg-white/5 blur-[120px] rounded-full pointer-events-none"></div>
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                    <div>
                        <h2 className="font-shrikhand text-4xl md:text-5xl lg:text-7xl mb-6 md:mb-8">Shared<br /><span className="text-gray-500">Audio.</span><br />Perfect<br /><span className="text-gray-500">Timing.</span></h2>
                        <p className="text-xl text-gray-400 font-light leading-relaxed mb-10">
                            {data.overview}
                        </p>
                        <a
                            href={data.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block border border-white/30 hover:border-white px-8 py-4 rounded-full text-sm uppercase tracking-widest transition-all duration-300 hover:bg-white hover:text-black"
                        >
                            Explore BeatLoom
                        </a>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        <div className="bg-white/5 border border-white/10 p-8 rounded-2xl backdrop-blur-sm hover:bg-white/10 transition-colors">
                            <h3 className="font-shrikhand text-2xl mb-6 text-white">Experience</h3>
                            <div className="flex flex-col gap-3">
                                {data.visualAesthetics.map((aesthetic, idx) => (
                                    <div key={idx} className="flex items-center gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-white/50"></div>
                                        <span className="text-sm uppercase tracking-widest text-gray-300">{aesthetic}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="bg-white/5 border border-white/10 p-6 md:p-8 rounded-2xl backdrop-blur-sm hover:bg-white/10 transition-colors sm:translate-y-12">
                            <h3 className="font-shrikhand text-2xl mb-6 text-white">Core Signals</h3>
                            <div className="flex flex-col gap-3">
                                {data.toneOfVoice.map((tone, idx) => (
                                    <div key={idx} className="flex items-center gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-white/50"></div>
                                        <span className="text-sm uppercase tracking-widest text-gray-300">{tone}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
