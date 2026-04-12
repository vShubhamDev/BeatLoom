export default function Footer() {
    return (
        <footer className="py-12 px-6 border-t border-white/10 bg-black relative z-10">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
                <p className="font-shrikhand text-3xl text-white italic drop-shadow-[2px_2px_0_rgba(230,185,61,0.5)]">BeatLoom</p>
                <div className="flex gap-6 text-sm text-gray-500 uppercase tracking-widest">
                    <a href="#" className="hover:text-white transition-colors">Twitter</a>
                    <a href="#" className="hover:text-white transition-colors">LinkedIn</a>
                    <a href="#" className="hover:text-white transition-colors">Instagram</a>
                </div>
                <p className="text-gray-600 text-sm">© {new Date().getFullYear()} BeatLoom. All rights reserved.</p>
            </div>
        </footer>
    );
}
