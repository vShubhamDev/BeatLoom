"use client";

import { useState } from "react";
import { toast } from "react-hot-toast";

export default function Contact() {
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const data = Object.fromEntries(formData.entries());

        if (!data.email || !data.message) {
            toast.error("Please fill in all required fields.");
            return;
        }

        setSubmitting(true);
        try {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 1500));
            toast.success("Message sent! We'll get back to you soon.");
            e.target.reset();
        } catch (error) {
            toast.error("Failed to send message. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section id="contact" className="relative bg-[#050505] px-6 py-24 md:py-32 lg:px-12">
            <div className="mx-auto max-w-7xl">
                <div className="grid gap-12 lg:grid-cols-2 lg:gap-24">
                    <div className="max-w-xl">
                        <div className="mb-6 inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[11px] uppercase tracking-[0.24em] text-[#E8E3D9]/70">
                            Get in Touch
                        </div>
                        <h2 className="font-shrikhand text-4xl leading-none text-[#E8E3D9] md:text-5xl lg:text-7xl">
                            Have questions? <br />
                            <span className="text-[#ef4444]">Let&apos;s talk.</span>
                        </h2>
                        <p className="mt-8 text-lg leading-relaxed text-white/65 md:text-xl">
                            Whether you&apos;re a creator, an engineer, or just a listener, we&apos;d love to hear
                            from you. Tell us how you want to use shared audio, and we&apos;ll help you get started.
                        </p>

                        <div className="mt-12 space-y-6">
                            {[
                                { label: "Email", value: "hello@beatloom.com" },
                                { label: "Support", value: "support@beatloom.com" },
                            ].map((item) => (
                                <div key={item.label} className="group cursor-pointer">
                                    <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#ef4444]/60 transition-colors group-hover:text-[#ef4444]">
                                        {item.label}
                                    </div>
                                    <div className="mt-1 text-xl font-medium text-[#E8E3D9]">
                                        {item.value}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-3xl border border-white/10 bg-[#14120f]/50 p-8 backdrop-blur-sm md:p-12">
                        <form className="space-y-6" onSubmit={handleSubmit}>
                            <div className="grid gap-6 md:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-white/40">
                                        Name
                                    </label>
                                    <input
                                        name="name"
                                        type="text"
                                        className="w-full border-b border-white/10 bg-transparent py-3 text-white transition-colors focus:border-[#ef4444] focus:outline-none"
                                        placeholder="Your name"
                                    />
                                </div>
                                <div>
                                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-white/40">
                                        Email
                                    </label>
                                    <input
                                        name="email"
                                        type="email"
                                        className="w-full border-b border-white/10 bg-transparent py-3 text-white transition-colors focus:border-[#ef4444] focus:outline-none"
                                        placeholder="hello@example.com"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-white/40">
                                    Message
                                </label>
                                <textarea
                                    name="message"
                                    rows={4}
                                    className="w-full border-b border-white/10 bg-transparent py-3 text-white transition-colors focus:border-[#ef4444] focus:outline-none"
                                    placeholder="What's on your mind?"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="group relative mt-4 inline-flex items-center gap-3 rounded-full bg-[#ef4444] px-8 py-4 text-sm font-bold uppercase tracking-widest text-[#050505] transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {submitting ? "Sending..." : "Send Message"}
                                <span className="text-xl transition-transform group-hover:translate-x-1">
                                    â†’
                                </span>
                            </button>
                        </form>
                    </div>
                </div>

                {/* Footer Links (Simplified) */}
                <div className="mt-24 flex flex-col items-center justify-between border-t border-white/5 pt-12 md:flex-row">
                    <div className="text-sm text-white/40">
                        &copy; {new Date().getFullYear()} BeatLoom. All rights reserved.
                    </div>
                    <div className="mt-6 flex gap-8 text-xs font-bold uppercase tracking-widest text-white/40 md:mt-0">
                        <a href="/privacy-policy" className="transition-colors hover:text-[#ef4444]">Privacy</a>
                        <a href="/cookie-policy" className="transition-colors hover:text-[#ef4444]">Cookies</a>
                        <a href="#" className="transition-colors hover:text-[#ef4444]">Twitter</a>
                        <a href="#" className="transition-colors hover:text-[#ef4444]">Instagram</a>
                    </div>
                </div>
            </div>
        </section>
    );
}
