import { Link, useNavigate } from "react-router-dom";
import { User, signOut } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { LogOut, User as UserIcon, Shield, LayoutDashboard, Home } from "lucide-react";

interface NavbarProps {
  user: User | null;
  isAdmin: boolean;
}

export default function Navbar({ user, isAdmin }: NavbarProps) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  return (
    <nav className="border-b border-white/5 px-12 py-6 flex items-center justify-between sticky top-0 bg-black/60 backdrop-blur-3xl z-50">
      <Link to="/" className="flex items-center gap-4 group">
        <div className="w-8 h-8 rounded-none bg-cyan-700/10 border border-cyan-500/20 flex items-center justify-center cyan-glow group-hover:bg-cyan-500 group-hover:border-cyan-400 transition-all corner-accents">
          <div className="w-1.5 h-1.5 bg-cyan-400"></div>
        </div>
        <div className="flex flex-col">
            <div className="flex items-center gap-2">
                <span className="font-display font-black text-sm text-white uppercase tracking-[0.2em] leading-none">Metaverse Tour</span>
                <img src="https://upload.wikimedia.org/wikipedia/commons/4/4a/Flag_of_Lesotho.svg" alt="Lesotho Flag" className="w-5 h-auto opacity-80" />
            </div>
            <span className="text-[8px] text-slate-500 font-mono font-bold tracking-[0.4em] uppercase leading-none mt-1.5">Lesotho</span>
        </div>
      </Link>

      <div className="flex items-center gap-10">
        <Link to="/" className="text-[10px] font-black text-slate-500 hover:text-cyan-400 transition-colors flex items-center gap-2 uppercase tracking-[0.2em]">
          <Home size={14} className="opacity-50" /> Home
        </Link>
        
        {user ? (
          <>
            <Link to="/dashboard" className="text-[10px] font-black text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-2 uppercase tracking-[0.2em]">
              <LayoutDashboard size={14} className="opacity-70" /> Dashboard
            </Link>
            {isAdmin && (
              <Link to="/admin-dashboard" className="text-[10px] font-black text-amber-500 hover:text-amber-400 transition-colors flex items-center gap-2 uppercase tracking-[0.2em]">
                <Shield size={14} className="opacity-70 shadow-[0_0_8px_rgba(245,158,11,0.5)]" /> Admin_Nexus
              </Link>
            )}
            <div className="flex items-center gap-6 pl-10 border-l border-white/5">
              <div className="flex items-center gap-4">
                <div className="relative">
                    {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-9 h-9 rounded-none border border-cyan-500/30 cyan-glow" />
                    ) : (
                    <div className="w-9 h-9 rounded-none bg-white/5 flex items-center justify-center border border-white/10">
                        <UserIcon size={16} className="text-slate-400" />
                    </div>
                    )}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-[10px] font-black text-white leading-none mb-1 uppercase tracking-widest">{user.displayName || "Active User"}</p>
                  <button 
                    onClick={handleLogout}
                    className="text-[9px] text-red-500/60 hover:text-red-400 transition-colors flex items-center gap-1 uppercase tracking-widest font-mono font-bold"
                  >
                    Logout <LogOut size={9} />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <Link 
            to="/auth" 
            className="px-8 py-3 bg-cyan-600/10 border border-cyan-500/30 text-cyan-400 font-display font-black text-[10px] uppercase tracking-[0.3em] hover:bg-cyan-500 hover:text-white transition-all cyan-glow corner-accents"
          >
            Sign In
          </Link>
        )}
      </div>
    </nav>
  );
}
