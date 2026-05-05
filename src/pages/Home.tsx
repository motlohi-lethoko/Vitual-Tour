import { motion } from "motion/react";
import LandingVR from "../components/vr/LandingVR";
import { Link } from "react-router-dom";
import { ArrowRight, Mountain, Globe, Compass, Play, Facebook, Twitter, Instagram, Shield } from "lucide-react";

import { useAuthState } from "react-firebase-hooks/auth";
import { auth, db } from "../lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { memo, useEffect, useState } from "react";

const MemoizedLandingVR = memo(LandingVR);

export default function Home() {
  const [user] = useAuthState(auth);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function checkAdmin() {
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        setIsAdmin(userDoc.data()?.role === 'admin' || user.email === 'motlohilethoko@gmail.com' || user.email === 'metaversetour2025@gmail.com');
      }
    }
    checkAdmin();
  }, [user]);

  return (
    <div className="relative min-h-[calc(100vh-70px)] bg-black overflow-x-hidden">
      <div className="absolute inset-0 h-[100vh]">
        <MemoizedLandingVR />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/40 to-transparent"></div>
        <div className="absolute inset-0 scanline opacity-20"></div>
      </div>
      
      {/* Hero Section */}
      <div className="relative z-10 w-full min-h-[100vh] flex flex-col justify-center px-12 md:px-24">
        <div className="max-w-5xl">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
          >
            <div className="flex items-center gap-4 mb-6">
              <p className="text-cyan-400 font-display font-black text-xs uppercase tracking-[0.5em]">
                Virtual Reality Experience
              </p>
              <div className="h-px flex-grow bg-white/10"></div>
              <img src="https://upload.wikimedia.org/wikipedia/commons/4/4a/Flag_of_Lesotho.svg" alt="Lesotho Flag" className="w-8 h-auto opacity-60 grayscale hover:grayscale-0 transition-all duration-700" />
            </div>
            
            <h1 className="text-7xl md:text-[11rem] font-display font-black tracking-tighter uppercase leading-[0.85] mb-4 text-white">
              Live the<br />
              <span className="text-glow">History</span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-400 mb-12 max-w-xl font-light leading-relaxed tracking-wide">
              Step into high-fidelity <span className="text-white font-medium">360° Unity WebGL Flyovers</span>. 
              Experience breathtaking aerial perspectives powered by neural architecture.
            </p>
            
            <div className="flex flex-col md:flex-row items-center gap-8 pointer-events-auto">
              <Link
                to={user ? "/dashboard" : "/auth"}
                className="group relative px-12 py-6 bg-white text-black font-black text-[10px] uppercase tracking-[0.4em] hover:bg-cyan-500 hover:text-white transition-all overflow-hidden w-full md:w-auto text-center"
              >
                <span className="relative z-10">{user ? "Enter Dashboard" : "Start Exploration"}</span>
                <div className="absolute top-0 left-0 w-full h-full bg-cyan-500 translate-y-full group-hover:translate-y-0 transition-transform"></div>
              </Link>
            </div>
            
            <div className="mt-12 flex items-center gap-6">
              <Link 
                to="/virtual-tour"
                className="flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center bg-white/5 backdrop-blur-md group-hover:border-cyan-500 group-hover:bg-cyan-500/10 transition-all">
                  <Play size={18} className="text-white fill-white group-hover:text-cyan-400 group-hover:fill-cyan-400" />
                </div>
                <span className="text-[9px] font-black text-white uppercase tracking-[0.3em] group-hover:text-cyan-400 transition-colors tracking-widest leading-none">Initialize 360° Flyover</span>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Vertical Social Links */}
        <div className="absolute right-12 top-1/2 -translate-y-1/2 hidden lg:flex flex-col gap-8 items-center">
            <div className="w-px h-20 bg-gradient-to-t from-white/20 to-transparent"></div>
            <Facebook size={18} className="text-slate-500 hover:text-cyan-400 cursor-pointer transition-colors" />
            <Twitter size={18} className="text-slate-500 hover:text-cyan-400 cursor-pointer transition-colors" />
            <Instagram size={18} className="text-slate-500 hover:text-cyan-400 cursor-pointer transition-colors" />
            <div className="w-px h-20 bg-gradient-to-b from-white/20 to-transparent"></div>
        </div>

        {/* Bottom Detail */}
        <div className="absolute bottom-24 left-12 md:left-24 max-w-sm hidden lg:block">
            <div className="flex gap-6 items-start">
                <div className="w-px h-16 bg-white/20"></div>
                <div>
                    <p className="text-[10px] font-black text-white uppercase tracking-widest mb-2">Full Immersion</p>
                    <div className="h-0.5 w-8 bg-cyan-500 mb-4"></div>
                </div>
            </div>
        </div>
      </div>

      <div className="relative z-20 bg-bg-dark">
        {/* Features Brief */}
        <div className="max-w-7xl mx-auto px-12 py-40 border-t border-white/5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              { icon: <Mountain size={28} />, title: "360° Flyovers", desc: "Experience pixel-perfect aerial views from mountain peaks to urban landscapes." },
              { icon: <Compass size={28} />, title: "AI Flight Oracle", desc: "Consult our neural guide to uncover data and history about each navigation point." },
              { icon: <Globe size={28} />, title: "Unity WebGL 360", desc: "Engage with optimized Unity WebGL flyover simulations directly in your browser." }
            ].map((feature, i) => (
              <div key={i} className="space-y-6">
                <div className="text-cyan-400 opacity-60">{feature.icon}</div>
                <h3 className="text-xl font-bold uppercase tracking-tight text-white">{feature.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed font-light italic">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Intuitive Guide Section */}
        <div className="max-w-5xl mx-auto px-8 py-32 border-t border-white/5">
          <div className="text-center mb-24">
            <h2 className="text-3xl md:text-5xl font-display font-black uppercase tracking-tighter mb-4 text-white">How it <span className="text-cyan-400 italic">Works</span></h2>
            <p className="text-slate-500 font-light tracking-wide uppercase text-[10px] tracking-[0.4em]">Initialize Your Journey</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-20">
            <div className="relative">
              <div className="w-12 h-12 border border-cyan-500/30 bg-cyan-500/5 flex items-center justify-center text-cyan-400 font-display font-black text-xl mb-8 corner-accents">01</div>
              <h3 className="text-lg font-bold uppercase tracking-tight text-white mb-4">Choose Location</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-light italic">Access our curated map of high-fidelity aerial flyovers and altitude simulations.</p>
            </div>
            
            <div className="relative">
              <div className="w-12 h-12 border border-purple-500/30 bg-purple-500/5 flex items-center justify-center text-purple-400 font-display font-black text-xl mb-8 corner-accents">02</div>
              <h3 className="text-lg font-bold uppercase tracking-tight text-white mb-4">Select Mode</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-light italic">Experience direct Unity 3D interactivity or photorealistic Google Earth map fly-overs.</p>
            </div>
            
            <div className="relative">
              <div className="w-12 h-12 border border-emerald-500/30 bg-emerald-500/5 flex items-center justify-center text-emerald-400 font-display font-black text-xl mb-8 corner-accents">03</div>
              <h3 className="text-lg font-bold uppercase tracking-tight text-white mb-4">Learn History</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-light italic">Ask questions in real-time to uncover hidden data about the navigated terrain.</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="max-w-7xl mx-auto px-8 py-20 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8 opacity-40">
          <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-slate-500">360° Unity Flyover // v2.4.0</p>
          <div className="flex gap-10">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest leading-none">Photogrammetry Enabled</span>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest leading-none">AI Guide v4.2</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
