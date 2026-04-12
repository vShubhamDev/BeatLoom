import Link from "next/link";

export default function PrivacyPolicy() {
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
                        Privacy Policy of<br />
                        <span className="text-[#c93b2b] drop-shadow-[2px_2px_0_rgba(201,59,43,0.2)]">BeatLoom</span>
                    </h1>
                    <p className="mt-6 text-gray-600 max-w-2xl text-[18px] font-medium">
                        This Privacy Policy explains how BeatLoom collects, uses, stores, and protects personal data when you browse the website, contact us, or interact with our shared audio synchronization experience.
                    </p>
                    <p className="mt-4 text-[14px] text-gray-400 uppercase tracking-widest font-bold">
                        Last Modified: February 27, 2026
                    </p>
                </div>

                <div className="space-y-12">
                    {/* Data Controller */}
                    <section className="bg-[#f8f9fa] rounded-3xl p-8 md:p-12">
                        <h2 className="text-[14px] font-bold text-gray-400 uppercase tracking-wider mb-6">Data Controller</h2>
                        <div className="space-y-4 text-gray-600 text-[16px] font-medium leading-relaxed">
                            <p className="font-black text-[#1a1a1a] text-[18px]">BeatLoom</p>
                            <p>The controller responsible for the processing of personal data described in this policy is the operator of the BeatLoom website and related communication channels.</p>
                            <p className="mt-4">Email: <a href="mailto:info@beatloom.com" className="text-[#c93b2b] font-bold hover:underline">info@beatloom.com</a></p>
                        </div>
                    </section>

                    {/* Data Summary */}
                    <section>
                        <h2 className="text-[20px] font-black text-[#1a1a1a] mb-6">Data Summary</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-[#f8f9fa] rounded-3xl p-8">
                                <h3 className="font-black text-[16px] text-[#1a1a1a] mb-3">Automatically collected data</h3>
                                <p className="text-[14px] font-medium text-gray-600 leading-relaxed">
                                    When you use BeatLoom, we may automatically collect technical and usage information such as device type, browser details, interaction events, IP-derived analytics, session activity, and page performance data.
                                </p>
                            </div>
                            <div className="bg-[#f8f9fa] rounded-3xl p-8">
                                <h3 className="font-black text-[16px] text-[#1a1a1a] mb-3">Data provided by the User</h3>
                                <p className="text-[14px] font-medium text-gray-600 leading-relaxed">
                                    We may collect personal data you choose to provide directly, such as your name, email address, and any message you send through our contact form or support channels.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Detailed Processing */}
                    <section>
                        <h2 className="text-[20px] font-black text-[#1a1a1a] mb-4">Details on the processing of Personal Data</h2>
                        <p className="text-gray-600 font-medium text-[16px] mb-8">
                            Below is an overview of the categories of personal data we process, the reasons we process them, and the services that may support these activities.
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
                                <p className="text-[14px] font-medium text-gray-600 mb-6">
                                    This data helps us understand website traffic, improve product messaging, measure feature interest, monitor stability, and maintain the performance of the BeatLoom experience.
                                </p>
                                <div className="space-y-3">
                                    <div className="flex items-center gap-4 p-4 border border-gray-100 rounded-2xl">
                                        <div className="text-red-500 font-black text-xl">A</div>
                                        <div>
                                            <p className="font-black text-[16px] text-[#1a1a1a]">Google Analytics 4</p>
                                            <div className="flex gap-2 mt-1">
                                                <span className="text-[12px] font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">Usage data</span>
                                                <span className="text-[12px] font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">Tracking Tools</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4 p-4 border border-gray-100 rounded-2xl">
                                        <div className="text-blue-500 font-black text-xl">G</div>
                                        <div>
                                            <p className="font-black text-[16px] text-[#1a1a1a]">Google Tag Manager</p>
                                            <div className="flex gap-2 mt-1">
                                                <span className="text-[12px] font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">Usage data</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4 p-4 border border-gray-100 rounded-2xl">
                                        <div className="text-gray-500 font-black text-xl">T</div>
                                        <div>
                                            <p className="font-black text-[16px] text-[#1a1a1a]">Google Fonts</p>
                                            <div className="flex gap-2 mt-1">
                                                <span className="text-[12px] font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">Usage data</span>
                                                <span className="text-[12px] font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">Technical requests</span>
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
                                <p className="text-[14px] font-medium text-gray-600 mb-6">
                                    We use this information to respond to inquiries, follow up on product interest, answer support questions, and manage legitimate communication related to BeatLoom.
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
                                            <span className="text-[12px] font-bold border border-gray-200 px-2 py-1 rounded-full text-gray-500">Email</span>
                                            <span className="text-[12px] font-bold border border-gray-200 px-2 py-1 rounded-full text-gray-500">Name</span>
                                            <span className="text-[12px] font-bold border border-gray-200 px-2 py-1 rounded-full text-gray-500">Message</span>
                                            <span className="text-[12px] font-bold border border-gray-200 px-2 py-1 rounded-full text-gray-500">Inquiry details</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Methods and place of processing */}
                    <section>
                        <h2 className="text-[20px] font-black text-[#1a1a1a] mb-6">Methods and place of processing</h2>
                        <div className="space-y-4 text-gray-600 text-[16px] font-medium leading-relaxed">
                            <p>
                                BeatLoom adopts appropriate technical and organizational measures to protect personal data against unauthorized access, alteration, disclosure, or destruction. Processing is performed using digital systems and limited-access workflows that are relevant to the purposes described in this policy.
                            </p>
                            <p>
                                Personal data may be processed by BeatLoom and by trusted service providers involved in hosting, analytics, communications, or website operations. Data is retained only for as long as necessary to fulfill the relevant purpose, comply with legal obligations, or resolve disputes where required.
                            </p>
                        </div>
                    </section>

                    {/* Your Rights (GDPR) */}
                    <section className="bg-[#0a0f1c] rounded-3xl p-8 md:p-12 text-white">
                        <h2 className="text-[24px] font-black mb-8">Your Rights (GDPR)</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-[14px] font-medium text-gray-300 mb-12">
                            <ul className="space-y-4 list-disc pl-4 marker:text-gray-600">
                                <li>Withdraw consent at any time</li>
                                <li>Object to processing of your Data</li>
                                <li>Access your Data</li>
                                <li>Verify and seek rectification</li>
                            </ul>
                            <ul className="space-y-4 list-disc pl-4 marker:text-gray-600">
                                <li>Restrict the processing of your Data</li>
                                <li>Have your Personal Data deleted or otherwise removed</li>
                                <li>Receive your Data and have it transferred to another controller</li>
                                <li>Lodge a complaint</li>
                            </ul>
                        </div>

                        <div className="border-t border-white/10 pt-8">
                            <h3 className="text-[12px] font-bold text-gray-500 uppercase tracking-widest mb-2">How to exercise these rights</h3>
                            <p className="text-[14px] font-medium text-gray-400 italic">
                                To exercise your rights, you can contact BeatLoom using the contact details listed in this document. Requests will be reviewed and handled as promptly as reasonably possible, subject to applicable law.
                            </p>
                        </div>
                    </section>

                    {/* Definitions */}
                    <section className="pt-8 border-t border-gray-200">
                        <h2 className="text-[20px] font-black text-[#1a1a1a] mb-8">Definitions and legal references</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="border-l-2 border-[#c93b2b] pl-4">
                                <h4 className="font-black text-[#1a1a1a] text-[16px] mb-2">Personal Data</h4>
                                <p className="text-[14px] font-medium text-gray-500 leading-relaxed">
                                    Any information that directly, indirectly, or in connection with other information — including a personal identification number — allows for the identification or identifiability of a natural person.
                                </p>
                            </div>
                            <div className="border-l-2 border-[#1a1a1a] pl-4">
                                <h4 className="font-black text-[#1a1a1a] text-[16px] mb-2">Usage Data</h4>
                                <p className="text-[14px] font-medium text-gray-500 leading-relaxed">
                                    Information collected automatically when this website is used, including technical details, browser activity, page interactions, traffic metrics, and similar analytical information.
                                </p>
                            </div>
                            <div className="border-l-2 border-[#c93b2b] pl-4">
                                <h4 className="font-black text-[#1a1a1a] text-[16px] mb-2">Data Controller</h4>
                                <p className="text-[14px] font-medium text-gray-500 leading-relaxed">
                                    The natural or legal person, public authority, agency or other body which, alone or jointly with others, determines the purposes and means of the processing of Personal Data.
                                </p>
                            </div>
                            <div className="border-l-2 border-[#1a1a1a] pl-4">
                                <h4 className="font-black text-[#1a1a1a] text-[16px] mb-2">Cookie</h4>
                                <p className="text-[14px] font-medium text-gray-500 leading-relaxed">
                                    Small sets of data stored in the User's browser.
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}
