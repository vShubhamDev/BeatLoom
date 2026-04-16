"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AuthShell({
    eyebrow,
    title,
    description,
    submitLabel,
    alternateLabel,
    alternateHref,
    alternateCta,
    fields,
    submitHref,
    submitEndpoint,
}) {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        setErrorMessage("");

        const formData = new FormData(event.currentTarget);
        const payload = Object.fromEntries(formData.entries());

        if (!submitEndpoint) {
            if (submitHref) {
                router.push(submitHref);
            }
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(submitEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });
            const result = await response.json();

            if (!response.ok) {
                setErrorMessage(result.message || "Something went wrong.");
                return;
            }

            if (submitHref) {
                router.push(submitHref);
            }
        } catch {
            setErrorMessage("Unable to reach the server right now.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="relative min-h-screen overflow-hidden bg-[#050505] px-5 py-14 md:py-24 text-white">
            <div className="pointer-events-none absolute inset-0 opacity-30">
                <div className="absolute left-[-6rem] top-16 h-72 w-72 rounded-full bg-[#D94A38]/10 blur-3xl"></div>
                <div className="absolute right-[-8rem] top-10 h-96 w-96 rounded-full bg-[#E8E3D9]/6 blur-3xl"></div>
                <div
                    className="absolute inset-0 opacity-20"
                    style={{
                        backgroundImage: "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)",
                        backgroundSize: "22px 22px",
                    }}
                ></div>
            </div>

            <div className="relative z-10 mx-auto flex min-h-[calc(100vh-12rem)] max-w-6xl items-center justify-center">
                <div className="grid w-full items-center gap-10 lg:gap-12 lg:grid-cols-[0.95fr_1.05fr]">
                    <div className="hidden lg:block max-w-xl">
                        <Link
                            href="/"
                            className="mb-8 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#E8E3D9]/70 transition-colors hover:text-[#E8E3D9]"
                        >
                            <span className="text-[#D94A38]">←</span>
                            Back to Home
                        </Link>

                        <div className="mb-5 inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-[11px] uppercase tracking-[0.24em] text-[#E8E3D9]/70">
                            {eyebrow}
                        </div>

                        <h1 className="font-shrikhand text-4xl leading-none text-[#E8E3D9] md:text-5xl lg:text-7xl">
                            {title}
                        </h1>

                        <p className="mt-8 max-w-lg text-lg leading-relaxed text-white/65 md:text-xl">
                            {description}
                        </p>

                        <div className="mt-10 space-y-4 text-white/70">
                            <div className="flex items-center gap-3">
                                <span className="h-2 w-2 rounded-full bg-[#D94A38]"></span>
                                Shared rooms built for fast, low-friction entry
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="h-2 w-2 rounded-full bg-[#D94A38]"></span>
                                A clean account flow that matches BeatLoom&apos;s premium feel
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="h-2 w-2 rounded-full bg-[#D94A38]"></span>
                                Simple forms now, ready for backend integration later
                            </div>
                        </div>
                    </div>

                    <div className="rounded-[2rem] border border-white/10 bg-[#14120f]/80 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl md:p-8">
                        <div className="rounded-[1.5rem] border border-white/5 bg-[#0d0d0d] p-6 md:p-8">
                            <div className="mb-8">
                                <h2 className="text-3xl font-semibold text-[#E8E3D9]">{submitLabel}</h2>
                                <p className="mt-2 text-sm leading-relaxed text-white/50">
                                    Fill in the details below to continue with BeatLoom.
                                </p>
                            </div>

                            <form className="space-y-4" onSubmit={handleSubmit}>
                                {fields.map((field) => (
                                    <div key={field.name}>
                                        <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-white/45">
                                            {field.label}
                                        </label>
                                        <input
                                            type={field.type}
                                            name={field.name}
                                            placeholder={field.placeholder}
                                            className="w-full rounded-2xl border border-white/8 bg-[#171717] px-5 py-4 text-white placeholder:text-white/30 focus:border-[#D94A38]/40 focus:outline-none"
                                        />
                                    </div>
                                ))}

                                {errorMessage ? (
                                    <div className="rounded-2xl border border-[#D94A38]/30 bg-[#D94A38]/10 px-4 py-3 text-sm text-[#FFD7D1]">
                                        {errorMessage}
                                    </div>
                                ) : null}

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full rounded-2xl bg-[#F0DFC0] px-6 py-4 text-sm font-bold uppercase tracking-[0.18em] text-[#111111] transition-transform hover:scale-[1.01]"
                                >
                                    {isSubmitting ? "Please wait..." : submitLabel}
                                </button>
                            </form>

                            <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/6 pt-5 text-sm text-white/50">
                                <span>{alternateLabel}</span>
                                <Link
                                    href={alternateHref}
                                    className="font-semibold uppercase tracking-[0.14em] text-[#D94A38] transition-colors hover:text-[#F0DFC0]"
                                >
                                    {alternateCta}
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
