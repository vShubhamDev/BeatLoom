import { data } from "../data/content";

export default function Marquee() {
    return (
        <div className="py-8 border-y border-white/10 bg-white/5 overflow-hidden flex whitespace-nowrap">
            <div className="animate-marquee flex gap-16 items-center w-max">
                {[...data.brandValues, ...data.brandValues, ...data.brandValues, ...data.brandValues].map((value, idx) => (
                    <span key={idx} className="text-2xl md:text-4xl font-shrikhand text-transparent bg-clip-text bg-gradient-to-r from-white/80 to-white/20 uppercase tracking-wider">
                        {value} <span className="mx-8 text-white/20">•</span>
                    </span>
                ))}
            </div>
        </div>
    );
}
