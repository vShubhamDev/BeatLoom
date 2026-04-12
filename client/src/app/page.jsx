import Navbar from "../components/Navbar";
import ScrollIndicator from "../components/ScrollIndicator";
import Hero from "../components/Hero";
import HeroSection2 from "../components/HeroSection2";
import ProductShowcase from "../components/ProductShowcase";
import Marquee from "../components/Marquee";
import About from "../components/About";
import Team from "../components/Team";
import FAQ from "../components/FAQ";
import Contact from "../components/Contact";
import Footer from "../components/Footer";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#050505] text-white font-sans selection:bg-white selection:text-black relative">
      {/* Neo-vintage Grain Overlay */}
      <div className="pointer-events-none fixed inset-0 z-50 h-full w-full opacity-[0.03] mix-blend-overlay" style={{ backgroundImage: 'url("https://grainy-gradients.vercel.app/noise.svg")' }}></div>

      <ScrollIndicator />
      <Navbar />
      <Hero />
      <HeroSection2 />
      <ProductShowcase />
      <Marquee />
      <About />
      <Team />
      <FAQ />
      <Contact />
      <Footer />
    </main>
  );
}
