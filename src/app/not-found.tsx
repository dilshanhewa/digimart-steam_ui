import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-white font-sans">
      <Navbar />
      
      <main className="flex-1 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Background glow effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#E8192C]/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-[#E8192C]/10 rounded-full blur-[80px] pointer-events-none" />
        
        {/* Content */}
        <div className="relative z-10 text-center flex flex-col items-center max-w-2xl">
          {/* Glitchy 404 text */}
          <h1 className="text-[120px] md:text-[180px] font-black leading-none tracking-tighter select-none relative"
              style={{
                fontFamily: "var(--font-bc)",
                background: "linear-gradient(180deg, #fff 0%, #a1a1aa 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent"
              }}>
            404
            {/* Subtle overlay for "glitch" feel */}
            <span className="absolute inset-0 translate-x-[4px] translate-y-[-2px] opacity-30 mix-blend-screen text-[#E8192C]" style={{WebkitTextFillColor: "currentColor"}}>404</span>
            <span className="absolute inset-0 translate-x-[-4px] translate-y-[2px] opacity-30 mix-blend-screen text-[#FF5561]" style={{WebkitTextFillColor: "currentColor"}}>404</span>
          </h1>
          
          <div className="mt-8 mb-4 inline-flex items-center gap-3 px-4 py-2 rounded-full border border-[#E8192C]/30 bg-[#E8192C]/10 text-[#FF5561]">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E8192C] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#E8192C]"></span>
            </span>
            <span className="text-sm font-bold tracking-widest uppercase">CONNECTION LOST</span>
          </div>
          
          <h2 className="text-2xl md:text-4xl font-bold mb-4 text-white">MISSION FAILED</h2>
          <p className="text-gray-400 text-lg mb-12 max-w-md mx-auto">
            The coordinates you're looking for have been wiped from our database. The game might have been removed, or the link is broken.
          </p>
          
          <Link href="/" 
                className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 bg-white text-black rounded-full font-black uppercase tracking-wider overflow-hidden transition-transform hover:scale-105 active:scale-95"
                style={{ fontFamily: "var(--font-bc)" }}>
            <span className="absolute inset-0 bg-gradient-to-r from-[#FF5561] to-[#E8192C] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <span className="relative flex items-center gap-2 group-hover:text-white transition-colors duration-300">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              RESPAWN AT BASE
            </span>
          </Link>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
