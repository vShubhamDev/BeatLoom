import Link from "next/link";

export default function CookiePolicy() {
    return (
        <main className="min-h-screen bg-white text-[#1a1a1a] py-32 px-6 font-work-sans">
            <div className="max-w-4xl mx-auto">
                <Link href="/" className="inline-flex items-center text-[#c93b2b] hover:text-[#a32f22] transition-colors mb-12 font-bold tracking-wider uppercase text-[14px]">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Back to Home
                </Link>

                <div className="mb-12">
                    <span className="bg-[#c93b2b] text-white text-[14px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-4 inline-block">Legal</span>
                    <h1 className="font-work-sans font-black text-5xl md:text-6xl text-[#1a1a1a] leading-tight tracking-tight">
                        Cookie Policy of<br />
                        <span className="text-[#c93b2b] drop-shadow-[2px_2px_0_rgba(201,59,43,0.2)]">BeatLoom</span>
                    </h1>
                    <p className="mt-6 text-gray-600 max-w-2xl text-[18px] font-medium">
                        This Cookie Policy explains how BeatLoom uses cookies and similar tracking technologies to operate the website, understand traffic, improve performance, and support a better product experience.
                    </p>
                    <p className="mt-4 text-[14px] text-gray-400 uppercase tracking-widest font-bold">
                        Last Modified: February 27, 2026
                    </p>
                </div>

                <div className="space-y-12">
                    {/* Introduction Card */}
                    <section className="bg-[#f8f9fa] rounded-3xl p-8 md:p-12">
                        <h2 className="text-[20px] font-black text-[#1a1a1a] mb-6">Introduction</h2>
                        <div className="space-y-4 text-gray-600 text-[16px] font-medium leading-relaxed">
                            <p>
                                Cookies and similar technologies help BeatLoom remember preferences, understand how visitors use the site, and support key website functionality.
                            </p>
                            <p>
                                In this policy, these tools are referred to as "Tracking Tools". Depending on how they are used, some may require your consent under applicable law.
                            </p>
                        </div>
                    </section>

                    {/* Use of Tracking Tools */}
                    <section>
                        <h2 className="text-[20px] font-black text-[#1a1a1a] mb-4">Use of Tracking Tools</h2>
                        <p className="text-[#c93b2b] font-bold text-[16px] mb-8 max-w-2xl">
                            BeatLoom uses Tracking Tools for core website functionality, traffic measurement, experience improvement, and communication-related analysis.
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Automatically collected data */}
                            <div className="border border-gray-200 rounded-3xl p-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-[#c93b2b]">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                                    </div>
                                    <div>
                                        <h3 className="font-black text-[18px] text-[#1a1a1a]">Automatically collected data</h3>
                                        <p className="text-[14px] text-gray-400 uppercase tracking-wider font-bold">Monitoring and Stats</p>
                                    </div>
                                </div>
                                <p className="text-[16px] font-medium text-gray-600 mb-6">
                                    These tools may collect technical usage data such as page visits, session behavior, browser information, referrer details, and aggregate engagement insights when you browse BeatLoom.
                                </p>
                                <div className="space-y-3">
                                    <div className="flex items-center gap-4 p-4 border border-gray-100 rounded-2xl">
                                        <div className="text-red-500 font-black text-xl">A</div>
                                        <div>
                                            <p className="font-black text-[16px] text-[#1a1a1a]">Google Analytics 4</p>
                                            <div className="flex gap-2 mt-1">
                                                <span className="text-[14px] font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">Usage data</span>
                                                <span className="text-[14px] font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">Tracking Tools</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4 p-4 border border-gray-100 rounded-2xl">
                                        <div className="text-blue-500 font-black text-xl">G</div>
                                        <div>
                                            <p className="font-black text-[16px] text-[#1a1a1a]">Google Tag Manager</p>
                                            <div className="flex gap-2 mt-1">
                                                <span className="text-[14px] font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">Usage data</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Data provided by the User */}
                            <div className="border border-gray-200 rounded-3xl p-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-500">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
                                    </div>
                                    <div>
                                        <h3 className="font-black text-[18px] text-[#1a1a1a]">Data provided by the User</h3>
                                        <p className="text-[14px] text-gray-400 uppercase tracking-wider font-bold">Support and Feedback</p>
                                    </div>
                                </div>
                                <p className="text-[16px] font-medium text-gray-600 mb-6">
                                    Some tools may work alongside information you submit voluntarily, such as contact details shared when you fill out a form or request a response from BeatLoom.
                                </p>
                                <div className="space-y-3">
                                    <div className="p-4 border border-gray-100 rounded-2xl">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
                                                <p className="font-black text-[16px] text-[#1a1a1a]">Contact Form</p>
                                            </div>
                                            <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                        </div>
                                        <div className="flex flex-wrap gap-2 mt-3">
                                            <span className="text-[14px] font-bold border border-gray-200 px-2 py-1 rounded-full text-gray-500">Email</span>
                                            <span className="text-[14px] font-bold border border-gray-200 px-2 py-1 rounded-full text-gray-500">Name</span>
                                            <span className="text-[14px] font-bold border border-gray-200 px-2 py-1 rounded-full text-gray-500">Message</span>
                                            <span className="text-[14px] font-bold border border-gray-200 px-2 py-1 rounded-full text-gray-500">Request details</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* How to manage preferences */}
                    <section>
                        <h2 className="text-[20px] font-black text-[#1a1a1a] mb-6">How to manage preferences</h2>
                        <div className="space-y-4 text-gray-600 text-[16px] font-medium leading-relaxed mb-8">
                            <p>
                                Where consent is required, you can give, refuse, or withdraw that consent through the relevant cookie or privacy controls made available on the website.
                            </p>
                            <p>
                                You can also control cookies through your browser settings, including viewing, blocking, or deleting stored cookies. Browser-level controls may not provide category-by-category consent management.
                            </p>
                        </div>

                        {/* Preference Center Banner */}
                        <div className="bg-[#c93b2b] rounded-3xl p-8 md:p-10 text-white">
                            <h3 className="text-[20px] font-black mb-3">Preference Center</h3>
                            <p className="text-white/80 text-[16px] font-medium mb-8 max-w-xl">
                                You can review and update your cookie choices at any time, or reset them to reopen the consent experience from the beginning.
                            </p>
                            <div className="flex flex-wrap gap-4 mb-8">
                                <button className="bg-white text-[#c93b2b] font-black text-[14px] tracking-wider uppercase px-6 py-3 rounded-full hover:bg-gray-100 transition-colors">
                                    Manage Preferences
                                </button>
                                <button className="bg-white/20 text-white font-black text-[14px] tracking-wider uppercase px-6 py-3 rounded-full hover:bg-white/30 transition-colors">
                                    Reset and Reopen Banner
                                </button>
                            </div>
                            <div className="flex gap-6 text-[14px] font-black tracking-widest uppercase">
                                <a href="/privacy-policy" className="hover:underline underline-offset-4">Full Privacy Policy</a>
                                <a href="#" className="hover:underline underline-offset-4">Browser Info</a>
                            </div>
                        </div>
                    </section>

                    {/* Definitions */}
                    <section className="pt-8 border-t border-gray-200">
                        <h2 className="text-[20px] font-black text-[#1a1a1a] mb-8">Definitions and legal references</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="border-l-2 border-[#c93b2b] pl-4">
                                <h4 className="font-black text-[#1a1a1a] text-[16px] mb-2">Tracking Tool</h4>
                                <p className="text-[14px] font-medium text-gray-500 leading-relaxed">
                                    Any technology — e.g. Cookies, unique identifiers, web beacons — that allows users to be tracked, collecting or saving information on the device.
                                </p>
                            </div>
                            <div className="border-l-2 border-[#1a1a1a] pl-4">
                                <h4 className="font-black text-[#1a1a1a] text-[16px] mb-2">Data Subject</h4>
                                <p className="text-[14px] font-medium text-gray-500 leading-relaxed">
                                    The natural person to whom the Personal Data refers.
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}
