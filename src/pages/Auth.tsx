import { useState, useEffect } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { motion } from "motion/react";
import { Link, useLocation } from "react-router-dom";
import { Mail, Lock, User, LogIn, Sparkles, Chrome, Shield, Terminal, ArrowLeft } from "lucide-react";

export default function Auth() {
  const [selectedRole, setSelectedRole] = useState<'user' | 'admin' | null>(() => {
    return sessionStorage.getItem('auth_choice') as 'user' | 'admin' | null;
  });
  
  const handleRoleSelect = (role: 'user' | 'admin') => {
    setSelectedRole(role);
    sessionStorage.setItem('auth_choice', role);
  };

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const location = useLocation();
  const isAdminRequest = selectedRole === 'admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const res = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(res.user, { displayName: name });
        // Initialize user in Firestore
        await setDoc(doc(db, "users", res.user.uid), {
          email,
          displayName: name,
          role: selectedRole || "user",
          subscriptionLevel: "free",
          joinedAt: serverTimestamp(),
          preferredLocations: []
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      // Check if user exists in Firestore, if not create
      const userDoc = await getDoc(doc(db, "users", result.user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, "users", result.user.uid), {
          email: result.user.email,
          displayName: result.user.displayName,
          photoURL: result.user.photoURL,
          role: selectedRole || "user",
          subscriptionLevel: "free",
          joinedAt: serverTimestamp(),
          preferredLocations: []
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!selectedRole) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-70px)] bg-black relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1a3a4a_0%,_#000000_100%)] opacity-40"></div>
        <div className="absolute inset-0 scanline opacity-10"></div>
        
        <div className="relative z-10 w-full max-w-4xl px-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl md:text-7xl font-display font-black text-white uppercase tracking-tighter mb-4">Select <span className="text-cyan-400">Access_Level</span></h2>
            <p className="text-slate-500 font-mono text-[10px] uppercase tracking-[0.4em]">Identify your role in the Basotho Metaverse</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleRoleSelect('user')}
              className="hud-glass p-12 border border-white/5 hover:border-cyan-500/50 transition-all flex flex-col items-center text-center group corner-accents"
            >
              <div className="w-20 h-20 bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-8 cyan-glow group-hover:bg-cyan-500 group-hover:text-black transition-colors">
                <Sparkles size={40} />
              </div>
              <h3 className="text-2xl font-display font-black text-white uppercase tracking-tight mb-4">Explorer Entry</h3>
              <p className="text-slate-400 text-xs font-light leading-relaxed italic">Access standard historical simulations, AI guidance, and community features.</p>
              <div className="mt-10 px-8 py-3 bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-slate-500 group-hover:text-white group-hover:border-white/30 transition-all">Initialize_Standard</div>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleRoleSelect('admin')}
              className="hud-glass p-12 border border-white/5 hover:border-amber-500/50 transition-all flex flex-col items-center text-center group corner-accents"
            >
              <div className="w-20 h-20 bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-8 shadow-[0_0_20px_rgba(245,158,11,0.2)] text-amber-500 group-hover:bg-amber-500 group-hover:text-black transition-colors">
                <Shield size={40} />
              </div>
              <h3 className="text-2xl font-display font-black text-white uppercase tracking-tight mb-4">Administrator</h3>
              <p className="text-slate-400 text-xs font-light leading-relaxed italic">Authorized access to system backend, node management, and meta-data control.</p>
              <div className="mt-10 px-8 py-3 bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-slate-500 group-hover:text-amber-500 group-hover:border-amber-500/30 transition-all">Request_Root_Link</div>
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-70px)] bg-black relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1a3a4a_0%,_#000000_100%)] opacity-40"></div>
      <div className="absolute inset-0 scanline opacity-10"></div>
      
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className={`w-full max-w-md hud-glass p-10 corner-accents relative z-10 border transition-colors duration-700 ${isAdminRequest ? 'border-amber-500/30' : 'border-cyan-500/30'}`}
      >
        <button 
           onClick={() => setSelectedRole(null)}
           className="absolute top-6 left-6 text-slate-600 hover:text-white transition-colors"
        >
            <ArrowLeft size={20} />
        </button>

        <div className="text-center mb-12">
          <div className={`w-20 h-20 border flex items-center justify-center mx-auto mb-6 corner-accents relative group transition-all duration-700 ${isAdminRequest ? 'bg-amber-500/10 border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.2)]' : 'bg-cyan-500/10 border-cyan-500/30 cyan-glow'}`}>
            <div className={`absolute inset-0 opacity-20 animate-pulse ${isAdminRequest ? 'bg-amber-400' : 'bg-cyan-400'}`}></div>
            {isAdminRequest ? (
               <Terminal className="text-amber-500 relative z-10" size={32} />
            ) : (
               <Sparkles className="text-cyan-400 relative z-10" size={32} />
            )}
          </div>
          <h2 className={`text-4xl font-display font-black tracking-tighter uppercase mb-2 leading-none transition-colors duration-700 ${isAdminRequest ? 'text-amber-500' : 'text-white'}`}>
            {isAdminRequest ? "System Root" : (isLogin ? "Authorization" : "Registry")}
          </h2>
          <p className="text-slate-500 text-[10px] uppercase tracking-[0.3em] font-mono font-bold">
            {isAdminRequest ? "Restricted Command Terminal" : (isLogin ? "Provide Nexus Credentials" : "Initialize New Entity Link")}
          </p>
        </div>

        {error && (
          <div className={`mb-8 p-4 bg-red-500/5 border border-red-500/20 text-red-500 text-[10px] font-mono uppercase tracking-widest text-center`}>
            [Error]: {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {!isLogin && !isAdminRequest && (
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
              <input
                type="text"
                placeholder="Identity Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-black/40 border border-white/5 px-12 py-4 text-sm focus:outline-none focus:border-cyan-500/50 transition-colors text-white font-mono placeholder:text-slate-700 placeholder:uppercase placeholder:text-[10px]"
              />
            </div>
          )}
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
            <input
              type="email"
              placeholder={isAdminRequest ? "Admin Identifier" : "Source Address"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={`w-full bg-black/40 border px-12 py-4 text-sm focus:outline-none transition-colors text-white font-mono placeholder:text-slate-700 placeholder:uppercase placeholder:text-[10px] ${isAdminRequest ? 'border-amber-500/20 focus:border-amber-500/50' : 'border-white/5 focus:border-cyan-500/50'}`}
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
            <input
              type="password"
              placeholder={isAdminRequest ? "Security Passcode" : "Encryption Key"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={`w-full bg-black/40 border px-12 py-4 text-sm focus:outline-none transition-colors text-white font-mono placeholder:text-slate-700 placeholder:uppercase placeholder:text-[10px] ${isAdminRequest ? 'border-amber-500/20 focus:border-amber-500/50' : 'border-white/5 focus:border-cyan-500/50'}`}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`group relative w-full font-black py-5 uppercase tracking-[0.4em] text-[10px] transition-all overflow-hidden ${isAdminRequest ? 'bg-amber-600 text-black hover:bg-amber-500' : 'bg-white text-black hover:bg-cyan-500 hover:text-white'}`}
          >
            <span className="relative z-10">
                {loading ? "Synchronizing..." : (isAdminRequest ? "Initialize Root Access" : (isLogin ? "Access Portal" : "Establish Link"))}
            </span>
            <div className={`absolute inset-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ${isAdminRequest ? 'bg-amber-400' : 'bg-cyan-600'}`}></div>
          </button>
        </form>

        <div className="relative my-10">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/5"></div>
          </div>
          <div className="relative flex justify-center text-[8px] uppercase tracking-[0.5em] font-mono">
            <span className="bg-[#050505] px-6 text-slate-700">Alternate Protocols</span>
          </div>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full bg-white/5 border border-white/10 text-slate-400 font-mono font-bold py-4 text-[10px] uppercase tracking-[0.2em] hover:bg-white/10 hover:text-white transition-all flex items-center justify-center gap-4"
        >
          <Chrome size={18} className={isAdminRequest ? "text-amber-500" : "text-cyan-500"} /> Google_Auth_Link
        </button>

        {!isAdminRequest && (
            <div className="mt-12 pt-8 border-t border-white/5 text-center">
            <p className="text-[10px] text-slate-600 uppercase tracking-widest font-mono">
                {isLogin ? "No active identity?" : "Existing entity detected?"}
                <button
                onClick={() => setIsLogin(!isLogin)}
                className="ml-3 text-cyan-500 font-black hover:text-cyan-400 underline transition-colors"
                >
                {isLogin ? "Initialize Entry" : "Re-enter Portal"}
                </button>
            </p>
            </div>
        )}

        {isAdminRequest && (
            <div className="mt-12 pt-8 border-t border-white/5 text-center">
                <Link to="/auth" className="text-[10px] text-slate-600 uppercase tracking-widest font-mono hover:text-cyan-400 transition-colors">
                    Return to Standard Authorization
                </Link>
            </div>
        )}
      </motion.div>
    </div>
  );
}
