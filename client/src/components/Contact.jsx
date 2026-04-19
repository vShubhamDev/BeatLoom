import Image from "next/image";

export default function Contact() {
    return (
        <section id="contact" className="py-16 md:py-32 px-5 md:px-6 bg-[#14120f] relative flex flex-col items-center justify-center min-h-screen">
            <div className="max-w-3xl mx-auto text-center relative z-10 w-full">
                {/* Heading */}
                <h2 className="font-shrikhand text-3xl sm:text-4xl md:text-6xl lg:text-7xl text-[#e8e3d9] leading-tight mb-6">
                    Want to bring <span className="text-[#1ed760] italic">everyone</span> <br className="hidden md:block" />
                    onto the same <span className="text-[#1ed760] italic">beat</span>?
                </h2>

                {/* Subheading */}
                <p className="text-white/70 text-lg md:text-xl max-w-2xl mx-auto mb-12 leading-relaxed font-light">
                    Tell us how you want to use <em className="text-white/90 font-medium">shared audio</em>, whether it&apos;s for events, spaces, experiences, or community listening. We&apos;ll help shape a synchronized playback flow that fits the room.
                </p>

                {/* Form */}
                <form className="w-full space-y-4 text-left">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            type="text"
                            placeholder="Your name"
                            className="w-full bg-[#1e1c1a] border border-white/5 rounded-xl px-4 py-4 text-white placeholder-gray-600 focus:outline-none focus:border-[#e6b93d]/50 transition-colors text-[15px]"
                        />
                        <div className="relative">
                            <input
                                type="email"
                                placeholder="Your email"
                                suppressHydrationWarning
                                className="w-full bg-[#1e1c1a] border border-white/5 rounded-xl px-4 py-4 text-white placeholder-gray-600 focus:outline-none focus:border-[#1ed760]/50 transition-colors text-[15px] pr-12"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-teal-500">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect width="20" height="16" x="2" y="4" rx="2" />
                                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                </svg>
                            </div>
                        </div>
                    </div>
                    <textarea
                        placeholder="Tell us about your room, event, or listening experience..."
                        rows="5"
                        className="w-full bg-[#1e1c1a] border border-white/5 rounded-xl px-4 py-4 text-white placeholder-gray-600 focus:outline-none focus:border-[#1ed760]/50 transition-colors resize-none text-[15px]"
                    ></textarea>

                    <button
                        type="submit"
                        className="w-full border-2 border-[#1ed760] text-[#1ed760] font-bold tracking-widest uppercase py-4 rounded-lg hover:bg-[#1ed760] hover:text-[#14120f] transition-all duration-300 mt-2"
                    >
                        Start the conversation
                    </button>
                </form>

                {/* Footer Links */}
                <div className="mt-24 flex flex-col items-center gap-6">
                    <div className="flex gap-6">
                        <a href="#" className="text-[#e8e3d9] hover:text-[#e6b93d] transition-colors">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                            </svg>
                        </a>
                        <a href="#" className="text-[#e8e3d9] hover:text-[#e6b93d] transition-colors">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                            </svg>
                        </a>
                    </div>
                    <div className="text-gray-500 text-sm">
                        <a href="/privacy-policy" className="hover:text-white underline decoration-gray-500 underline-offset-4">Privacy Policy</a>
                        <span className="mx-2">|</span>
                        <a href="/cookie-policy" className="hover:text-white underline decoration-gray-500 underline-offset-4">Cookie Policy</a>
                    </div>
                </div>
            </div>
        </section>
    );
}
