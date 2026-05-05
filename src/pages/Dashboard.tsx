import { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy, doc, setDoc, serverTimestamp, updateDoc, limit } from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Mountain, Play, Star, Lock, Crown, Loader2, Map as MapIcon, Activity, Shield, Globe, ThermometerSun, Wind, Radio, User, X, CheckCircle, Box, CreditCard, ShieldCheck } from "lucide-react";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import InteractiveMap from "../components/InteractiveMap";
import ProfileSettings from "../components/layout/ProfileSettings";
import FeedbackSection from "../components/layout/FeedbackSection";
import BookingManager from "../components/BookingManager";
import AIChatGuide from "../components/AIChatGuide";
import UnitySimulation from "../components/UnitySimulation";
import WelcomeNarrator from "../components/WelcomeNarrator";
import { logUserActivity, UserAction } from "../lib/activityTracker";

interface Experience {
  id: string;
  title: string;
  description: string;
  unityUrl: string;
  thumbnailUrl: string;
  levelRequired: 'free' | 'premium';
  type?: 'unity' | 'google-earth';
  lat?: number;
  lng?: number;
}


export default function Dashboard() {
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [quests, setQuests] = useState<any[]>([]);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [systemConfig, setSystemConfig] = useState<any>(null);
  const [userActivities, setUserActivities] = useState<any[]>([]);

  useEffect(() => {
    // Experiences, Quests, User Profile listeners...
    const q = query(collection(db, "experiences"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const exps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Experience));
      setExperiences(exps);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "experiences");
    });

    const questsQ = query(collection(db, "quests"), orderBy("createdAt", "desc"));
    const questsUnsub = onSnapshot(questsQ, (snapshot) => {
        const qList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setQuests(qList);
    }, (error) => {
        handleFirestoreError(error, OperationType.LIST, "quests");
    });

    const userUnsub = onSnapshot(doc(db, "users", auth.currentUser!.uid), (snapshot) => {
        if (snapshot.exists()) {
            setUserProfile(snapshot.data());
        }
    }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${auth.currentUser?.uid}`);
    });

    // Activities listener for tracking performance
    const activitiesQ = query(
        collection(db, `users/${auth.currentUser!.uid}/activities`),
        orderBy("timestamp", "desc"),
        limit(5)
    );
    const activitiesUnsub = onSnapshot(activitiesQ, (snapshot) => {
        const aList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setUserActivities(aList);
    }, (error) => {
        handleFirestoreError(error, OperationType.LIST, `users/${auth.currentUser?.uid}/activities`);
    });

    // System Config listener
    const configUnsub = onSnapshot(doc(db, "config", "system"), (snapshot) => {
        if (snapshot.exists()) {
            setSystemConfig(snapshot.data());
        }
        setLoading(false);
    }, (error) => {
        handleFirestoreError(error, OperationType.GET, "config/system");
        setLoading(false);
    });

    return () => { unsub(); questsUnsub(); userUnsub(); configUnsub(); activitiesUnsub(); };
  }, []);

  const handlePayPalSuccess = async (details: any) => {
    console.log("Payment successful:", details);
    try {
        await updateDoc(doc(db, "users", auth.currentUser!.uid), {
            subscriptionLevel: "premium",
            updatedAt: serverTimestamp()
        });
        alert("Authentication successful. Premium protocols initialized.");
    } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser?.uid}`);
    }
  };

  const isPremium = userProfile?.subscriptionLevel === 'premium';
  const heroLocked = systemConfig?.heroUnityConfig?.isLocked && !isPremium;
  const hasUnityBuild = !!(systemConfig?.heroUnityConfig?.loaderUrl && systemConfig?.heroUnityConfig?.dataUrl);

  return (
    <PayPalScriptProvider options={{ "clientId": "test", components: "buttons", currency: "USD" }}>
      <div className="max-w-7xl mx-auto px-10 py-12">
        {/* Global Network Status HUD */}
        <div className="flex flex-wrap gap-4 mb-12">
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="hud-glass px-8 py-4 border-white/5 flex items-center gap-6 bg-cyan-950/10 cursor-help group"
          >
            <div className="relative">
                <Radio size={16} className="text-cyan-400 animate-pulse" />
                <div className="absolute inset-0 bg-cyan-400/20 blur-xl animate-pulse"></div>
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] font-mono text-slate-500 uppercase tracking-widest leading-none">Net_Status</span>
              <span className="text-[10px] font-mono font-bold text-white uppercase tracking-widest mt-1.5 flex items-center gap-2">
                Global_Sync: <span className="text-cyan-400">Stable</span>
              </span>
            </div>
            <div className="w-px h-8 bg-white/10 mx-2"></div>
            <div className="flex flex-col">
              <span className="text-[8px] font-mono text-slate-500 uppercase tracking-widest leading-none">System_Link</span>
              <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-widest mt-1.5 group-hover:animate-bounce">12ms_Optimal</span>
            </div>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="hud-glass px-8 py-4 border-white/5 flex items-center gap-6 bg-amber-950/10 cursor-help group"
          >
            <div className="relative">
                <ThermometerSun size={16} className="text-amber-500 group-hover:rotate-45 transition-transform duration-500" />
                <div className="absolute inset-0 bg-amber-500/10 blur-xl"></div>
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] font-mono text-slate-500 uppercase tracking-widest leading-none">Environment_Buffer</span>
              <span className="text-[10px] font-mono font-bold text-white uppercase tracking-widest mt-1.5 flex items-center gap-3">
                Maseru_LSO: <span className="text-amber-500 underline decoration-dotted decoration-amber-500/40 underline-offset-4">14°C</span>
              </span>
            </div>
            <div className="w-px h-8 bg-white/10 mx-2"></div>
            <div className="flex flex-col items-center">
                <Wind size={16} className="text-slate-400 mb-1" />
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest">WNW 12km/h</span>
            </div>
          </motion.div>

          <div className="ml-auto hidden xl:flex items-center gap-8 hud-glass px-8 py-4 border-white/5 bg-black/40">
             <div className="flex items-center gap-4">
                <div className="relative flex items-center justify-center">
                    <div className="w-3 h-3 bg-green-500/20 rounded-full animate-ping absolute"></div>
                    <div className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.6)]"></div>
                </div>
                <div className="flex flex-col">
                    <span className="text-[8px] font-mono text-slate-500 uppercase tracking-widest leading-none">Access_Points</span>
                    <span className="text-[10px] font-mono text-white font-bold uppercase tracking-widest mt-1.5">1,204_LIVE</span>
                </div>
             </div>
             <div className="w-px h-8 bg-white/10"></div>
             <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                    <div key={i} className={`w-1 h-3 rounded-full ${i < 4 ? 'bg-cyan-500' : 'bg-white/10'}`}></div>
                ))}
             </div>
          </div>
        </div>

        {/* MODULE 01: Unity WebGL 3D Simulation (Character Movement) */}
        <section className="mb-24">
            <div className="flex items-center gap-4 mb-6">
                <span className="text-[10px] px-3 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-mono font-bold tracking-[0.2em] uppercase leading-none flex items-center gap-2">
                  <Box size={12} /> MODULE_01 // Unity_3D_Character_Simulation
                </span>
                <div className="h-px bg-white/5 flex-grow"></div>
                <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest px-4 border border-white/5 py-1">
                    Movement_Protocol: ACTIVE
                </div>
            </div>
            
            <div className="relative h-[650px] overflow-hidden corner-accents border border-white/5 bg-black group">
              {heroLocked ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-12 bg-gradient-to-br from-cyan-950/20 via-black to-blue-950/20">
                   <div className="relative mb-12">
                      <div className="w-48 h-48 border border-white/5 flex items-center justify-center group-hover:border-white/10 transition-all duration-700 relative">
                          <div className="absolute inset-0 bg-cyan-500/5 blur-3xl group-hover:bg-cyan-500/10"></div>
                          <Box size={100} className="text-white opacity-10 group-hover:opacity-30 group-hover:scale-110 transition-all duration-700" />
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                              <p className="text-[14px] font-display font-black text-white/40 uppercase tracking-[0.8em]">Unity</p>
                              <p className="text-[8px] font-mono text-white/20 uppercase tracking-[0.3em] mt-2">Core_Engine</p>
                          </div>
                      </div>
                      <div className="absolute -top-4 -right-4 w-14 h-14 bg-black border border-amber-500/50 flex items-center justify-center text-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.2)] corner-accents">
                          <Lock size={24} />
                      </div>
                   </div>
                   
                   <div className="text-center max-w-2xl space-y-8">
                      <div>
                        <h2 className="text-5xl font-display font-black text-white uppercase tracking-tighter mb-4 leading-none text-glow">
                            {systemConfig?.heroUnityConfig?.title || "Simulation Encrypted"}
                        </h2>
                        <div className="flex items-center justify-center gap-4 text-slate-500 text-[10px] font-mono uppercase tracking-[0.2em]">
                            <span className="flex items-center gap-2"><CreditCard size={12} /> Transaction Required</span>
                            <span className="w-1 h-1 bg-slate-800 rounded-full"></span>
                            <span className="flex items-center gap-2 text-cyan-500/60"><ShieldCheck size={12} /> Tier_1 Clearance</span>
                        </div>
                      </div>

                      <p className="text-slate-400 text-xs font-mono uppercase tracking-widest leading-relaxed italic max-w-lg mx-auto bg-white/5 p-6 border-x border-white/10">
                        "{systemConfig?.heroUnityConfig?.description || "A photorealistic 3D environment with interactive character movement. Unlock for full spatial telemetry."}"
                      </p>
                      
                      <div className="mx-auto w-full max-w-sm transform group-hover:scale-[1.02] transition-transform">
                         <div className="bg-white/5 border border-white/10 p-4 mb-6">
                            <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 uppercase tracking-widest pb-3 border-b border-white/5 mb-3">
                                <span>License_Cost</span>
                                <span className="text-white font-bold">$19.99_USD</span>
                            </div>
                            <PayPalButtons
                                style={{ layout: "horizontal", height: 48, color: "gold", shape: "rect", label: "pay" }}
                                createOrder={(_data, actions) => actions.order.create({
                                    intent: "CAPTURE",
                                    purchase_units: [{ amount: { value: "19.99", currency_code: "USD", breakdown: { item_total: { value: "19.99", currency_code: "USD" } } } }]
                                })}
                                onApprove={async (_data, actions) => {
                                    const details = await actions.order?.capture();
                                    handlePayPalSuccess(details);
                                }}
                            />
                         </div>
                         <p className="text-[8px] font-mono text-slate-700 uppercase tracking-[0.3em]">Encrypted_Link via PayPal_Secure_Nexus_v4.2</p>
                      </div>
                   </div>
                </div>
              ) : (
                <div className="absolute inset-0 bg-black">
                   {hasUnityBuild ? (
                     <UnitySimulation config={systemConfig.heroUnityConfig} />
                   ) : (
                     <div className="w-full h-full flex flex-col items-center justify-center text-slate-700 bg-white/[0.02]">
                        <div className="relative mb-8">
                            <Activity size={64} className="opacity-10 animate-pulse" />
                            <div className="absolute inset-0 bg-white/5 blur-3xl"></div>
                        </div>
                        <span className="text-[12px] font-mono uppercase tracking-[0.6em] text-white/40">Awaiting_Deployment_Protocol</span>
                        <p className="text-[9px] mt-4 opacity-50 font-mono tracking-widest">ADMIN_NEXUS must commit build manifest (Loader/Data/Wasm)</p>
                     </div>
                   )}
                </div>
              )}
              <div className="absolute inset-0 pointer-events-none border border-white/10 corner-accents"></div>
            </div>
        </section>

        {/* MODULE 02: Unity WebGL Flyover Video (360 Experience) */}
        <section className="mb-24">
            <div className="flex items-center gap-4 mb-6">
                <span className="text-[10px] px-3 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-mono font-bold tracking-[0.2em] uppercase leading-none flex items-center gap-2">
                  <Play size={12} /> MODULE_02 // Unity_WebGL_Flyover_360
                </span>
                <div className="h-px bg-white/5 flex-grow"></div>
            </div>
            <div className="group block">
                <div className="relative h-[300px] bg-gradient-to-r from-cyan-950/40 to-black border border-cyan-500/20 shadow-[0_0_50px_rgba(34,211,238,0.05)] overflow-hidden flex items-center p-12 group-hover:border-cyan-400 group-hover:shadow-[0_0_80px_rgba(34,211,238,0.1)] transition-all duration-700">
                    <div className="absolute top-0 right-0 h-full w-3/4 opacity-30 grayscale transition-all duration-1000 group-hover:grayscale-0 group-hover:opacity-60 group-hover:scale-105">
                         <img src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1200" alt="Aerial Flyover" className="h-full w-full object-cover" />
                    </div>
                    <div className="relative z-10 w-full flex flex-col md:flex-row md:items-end justify-between gap-10">
                        <div>
                            <div className="flex items-center gap-3 mb-6 text-cyan-400">
                                 <div className="w-12 h-[1px] bg-cyan-400 shadow-[0_0_10px_cyan]"></div>
                                 <span className="text-[10px] font-mono font-black uppercase tracking-[0.5em]">Aerial_Immersion // 360_Degree_Telemetry</span>
                            </div>
                            <h2 className="text-5xl md:text-6xl font-display font-black text-white uppercase tracking-tighter mb-4 leading-none">360° Unity <br/> <span className="text-cyan-400 italic">Flyover Video</span></h2>
                            <p className="text-slate-400 text-sm max-w-lg font-light leading-relaxed tracking-wide">
                                Experience a breathtaking aerial perspective with our Unity WebGL high-fidelity 360° flyover simulation. Automated drone-pathing for complete spatial awareness.
                            </p>
                        </div>
                        <div className="flex items-center gap-6">
                             <div className="text-right hidden md:block">
                                 <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Status</p>
                                 <p className="text-sm font-display font-black text-white uppercase">Operational</p>
                             </div>
                             <Link 
                                to="/experience/unity-flyover-360"
                                className="w-24 h-24 border-2 border-cyan-400 flex items-center justify-center text-cyan-400 bg-cyan-400/5 group-hover:bg-cyan-400 group-hover:text-black transition-all duration-500 shadow-[0_0_40px_rgba(34,211,238,0.4)]"
                             >
                                 <Play size={40} fill="currentColor" />
                             </Link>
                        </div>
                    </div>
                    
                    {/* Decorative glitch squares */}
                    <div className="absolute top-0 left-1/3 w-1 h-32 bg-cyan-500/20 -rotate-45"></div>
                    <div className="absolute bottom-0 right-1/4 w-32 h-1 bg-cyan-500/20 -rotate-45"></div>
                </div>
            </div>
        </section>

        {/* MODULE 03: Google Earth Maps (Touring Interaction) */}
        <section className="mb-24">
            <div className="flex items-center gap-4 mb-6">
                <span className="text-[10px] px-3 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-mono font-bold tracking-[0.2em] uppercase leading-none flex items-center gap-2">
                  <MapIcon size={12} /> MODULE_03 // Google_Earth_Tactical_Interface
                </span>
                <div className="h-px bg-white/5 flex-grow"></div>
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2 text-[8px] font-mono text-slate-500">
                        <Globe size={10} className="text-cyan-400" /> SATELLITE_FEED_ACTIVE
                    </div>
                </div>
            </div>
            
            <div className="relative">
                <InteractiveMap locations={experiences.filter(e => e.lat && e.lng).map(e => ({
                    id: e.id,
                    title: e.title,
                    lat: e.lat!,
                    lng: e.lng!,
                    thumbnailUrl: e.thumbnailUrl,
                    description: e.description,
                    type: e.type === 'google-earth' ? 'TERRAIN_SCAN' : 'VR_SIM'
                }))} />
                
                {/* Overlay interaction Hint */}
                <div className="absolute bottom-10 right-10 z-20 hud-glass px-6 py-4 bg-black/80 border-cyan-500/30 pointer-events-none">
                    <p className="text-[8px] font-mono text-cyan-400 uppercase tracking-widest mb-2">Navigation_Hint</p>
                    <p className="text-[10px] text-white font-medium">Drag to explore. Scroll to zoom. Hover markers for tactical intel.</p>
                </div>
            </div>
        </section>

      <div className="pt-12 border-t border-white/5 mb-16">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1.5 h-1.5 bg-cyan-500 animate-pulse outline outline-4 outline-cyan-500/20"></div>
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-[0.4em]">Active_Session // Experience_Portal</span>
        </div>
        <h1 className="text-4xl md:text-7xl font-display font-black uppercase tracking-tighter leading-none mb-12 text-white text-glow">
          Explorer <span className="text-cyan-400 italic font-medium">Command_Center</span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Column 1: Identity & Subscription */}
          <div className="lg:col-span-4 space-y-8">
            <div className="hud-glass p-8 corner-accents relative overflow-hidden group min-h-[440px] flex flex-col justify-between">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
                  <Crown size={80} className="text-cyan-400" />
              </div>
              <div className="absolute inset-0 scanline opacity-5"></div>
              
              <div>
                <h3 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-[0.4em] mb-10 flex items-center gap-3">
                   <div className="w-2 h-2 bg-cyan-400 shadow-[0_0_8px_cyan]"></div> User_Identity.log
                </h3>
                
                <div className="flex items-center justify-between mb-10">
                  <div className="flex items-center gap-5">
                    <div className="w-20 h-20 border border-cyan-500/30 p-1 bg-black group/avatar relative">
                        <div className="w-full h-full overflow-hidden bg-white/5 relative">
                            {userProfile?.photoURL ? (
                                <img src={userProfile.photoURL} alt="Profile" className="w-full h-full object-cover grayscale brightness-125" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-700">
                                    <User size={40} />
                                </div>
                            )}
                        </div>
                        <button 
                            onClick={() => setIsProfileOpen(true)}
                            className="absolute inset-0 bg-cyan-500/40 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center text-black"
                        >
                            <Shield size={20} />
                        </button>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-2xl font-display font-black text-white uppercase tracking-tight leading-none">LEVEL_{userProfile?.level || 1}</span>
                      <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-[0.3em] mt-3">{userProfile?.displayName || "UNNAMED_ENTITY"}</span>
                      <span className="text-[9px] font-mono text-slate-600 uppercase tracking-widest mt-2">{auth.currentUser?.email}</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsProfileOpen(true)}
                    className={`w-14 h-14 flex items-center justify-center border transition-all duration-500 hover:border-cyan-500 hover:scale-110 ${isPremium ? 'bg-cyan-500/10 text-cyan-400 border-cyan-400/40 cyan-glow' : 'bg-white/5 text-slate-700 border-white/10 opacity-40 hover:opacity-100'}`}
                  >
                    {isPremium ? <Crown size={24} /> : <Lock size={24} />}
                  </button>
                </div>
              </div>

              <div className="space-y-8">
                  <div className="p-6 bg-black/40 border border-white/5 relative group/item">
                      <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500 opacity-30 group-hover/item:opacity-100 transition-opacity"></div>
                      <div className="flex justify-between items-end mb-4">
                          <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">Cognitive_XP_Sync</span>
                          <span className="text-sm font-display font-black text-white">{(userProfile?.xp || 0)} / {(userProfile?.level || 1) * 1000}</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 relative overflow-hidden">
                          <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(((userProfile?.xp || 0) / ((userProfile?.level || 1) * 1000)) * 100, 100)}%` }}
                              transition={{ duration: 1.5, ease: "circOut" }}
                              className="h-full bg-cyan-500 shadow-[0_0_15px_cyan]" 
                          />
                      </div>
                  </div>

                {!isPremium && (
                  <div className="pt-4">
                    <p className="text-[9px] text-slate-600 mb-6 leading-relaxed font-mono uppercase tracking-[0.2em] text-center">
                      Request tier_elevation for photorealistic terrain extraction.
                    </p>
                    <div className="opacity-90 grayscale hover:grayscale-0 transition-all duration-700 scale-95 origin-center">
                      <PayPalButtons
                        style={{ layout: "horizontal", height: 40, color: "blue", shape: "rect", label: "pay" }}
                        createOrder={(_data, actions) => actions.order.create({
                            intent: "CAPTURE",
                            purchase_units: [{ amount: { value: "9.99", currency_code: "USD" } }]
                        })}
                        onApprove={async (_data, actions) => {
                          const details = await actions.order?.capture();
                          handlePayPalSuccess(details);
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Column 2: Bookings & Active Quests */}
          <div className="lg:col-span-5 space-y-8">
            <div className="hud-glass p-8 corner-accents relative min-h-[300px]">
               <div className="flex justify-between items-center mb-8">
                    <h3 className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-[0.4em] flex items-center gap-3">
                        <Star size={12} className="animate-pulse" /> Active_Quests.sh
                    </h3>
                    <span className="text-[8px] font-mono text-slate-600 uppercase tracking-widest">{(userProfile?.completedQuests?.length || 0)} / {quests.length} Completed</span>
               </div>
               
               <div className="space-y-4">
                    {quests.length === 0 ? (
                        <p className="text-[10px] font-mono text-slate-600 italic">No available challenges in this grid sector...</p>
                    ) : (
                        quests.map((quest) => {
                            const isCompleted = userProfile?.completedQuests?.includes(quest.id);
                            return (
                                <div key={quest.id} className={`p-5 border ${isCompleted ? 'bg-cyan-500/5 border-cyan-500/30' : 'bg-white/5 border-white/10'} relative overflow-hidden group`}>
                                    {isCompleted && <div className="absolute top-2 right-2 text-cyan-400"><CheckCircle size={14} /></div>}
                                    <h4 className={`text-xs font-display font-black uppercase mb-1 ${isCompleted ? 'text-cyan-400' : 'text-white'}`}>{quest.title}</h4>
                                    <p className="text-[10px] text-slate-500 mb-3">{quest.description}</p>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-[8px] font-mono font-bold px-2 py-0.5 border ${isCompleted ? 'border-cyan-500/20 text-cyan-500/60' : 'border-amber-500/40 text-amber-500'}`}>+{quest.xpReward} XP</span>
                                        {!isCompleted && quest.targetExperienceId && (
                                            <Link 
                                                to={`/experience/${quest.targetExperienceId}`}
                                                className="text-[9px] font-mono text-cyan-400 hover:underline uppercase tracking-widest"
                                            >
                                                Locate_Node
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
               </div>
            </div>

            <div className="hud-glass p-8 corner-accents relative min-h-[440px]">
              <div className="absolute inset-0 scanline opacity-5 pointer-events-none"></div>
              <BookingManager />
            </div>
          </div>

          {/* Column 3: activity & Milestones */}
          <div className="lg:col-span-3 space-y-8">
            {/* Activity Logs */}
            <div className="hud-glass p-8 border-white/5 relative bg-[#050505] group/logs min-h-[260px]">
               <div className="flex justify-between items-center mb-8">
                  <h3 className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-[0.4em] flex items-center gap-3">
                      <Activity size={12} className="group-hover/logs:animate-pulse" /> Performance_History
                  </h3>
                  <div className="flex gap-1.5">
                      {[1,2,3].map(i => <div key={i} className={`w-1 h-3 ${i === 1 ? 'bg-cyan-500' : 'bg-white/10'}`}></div>)}
                  </div>
              </div>
              <div className="space-y-5">
                 {userActivities.length === 0 ? (
                    <p className="text-[10px] font-mono text-slate-600 italic">No historical activities decrypted yet...</p>
                 ) : (
                    userActivities.map((log: any, i) => (
                        <motion.div 
                          key={log.id || i} 
                          whileHover={{ x: 5 }}
                          className="flex flex-col gap-1 border-l border-white/10 pl-4 py-1 hover:border-cyan-500/50 transition-colors cursor-crosshair group/item"
                        >
                           <div className="flex justify-between items-center text-[10px]">
                              <span className="text-white font-bold font-mono group-hover/item:text-cyan-400">{log.action.replace('_', ' ')}</span>
                              <span className="text-[8px] text-slate-600 font-mono italic">
                                {log.timestamp?.toDate ? new Date(log.timestamp.toDate()).toLocaleTimeString() : 'Recent'}
                              </span>
                           </div>
                           <span className="text-[9px] text-slate-500 uppercase tracking-widest font-mono truncate">{log.sector}</span>
                        </motion.div>
                    ))
                 )}
              </div>
              <div className="mt-8 pt-6 border-t border-white/5 flex justify-between items-center">
                 <span className="text-[8px] font-mono text-cyan-500 animate-pulse uppercase tracking-[0.3em]">Streaming_AI_Intelligence</span>
                 <div className="flex gap-2">
                      <div className="w-1.5 h-1.5 bg-cyan-500/20"></div>
                      <div className="w-1.5 h-1.5 bg-cyan-500/50 animate-bounce"></div>
                      <div className="w-1.5 h-1.5 bg-cyan-400 shadow-[0_0_5px_cyan]"></div>
                 </div>
              </div>
            </div>

            {/* Achievements Preview */}
            <div className="hud-glass p-8 border-white/5 corner-accents">
               <h3 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-[0.4em] mb-8">Spatial_Milestones</h3>
               <div className="flex flex-wrap gap-4">
                  <motion.div 
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    className="w-14 h-14 border border-cyan-500/30 flex items-center justify-center bg-cyan-500/10 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)]" 
                    title="First Ascent"
                  >
                     <Mountain size={20} />
                  </motion.div>
                  <div className="w-14 h-14 border border-white/10 flex items-center justify-center bg-white/5 text-slate-700 opacity-40" title="Explorer - Locked">
                     <Globe size={20} />
                  </div>
                  <div className="w-14 h-14 border border-white/10 flex items-center justify-center bg-white/5 text-slate-700 opacity-40" title="Shield - Locked">
                     <Shield size={20} />
                  </div>
                  <div className="w-14 h-14 border border-white/10 flex items-center justify-center bg-white/5 text-slate-500 text-[11px] font-black uppercase font-mono">
                     +4
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row justify-between items-end mb-12 gap-8">
        <div>
          <div className="flex items-center gap-4 mb-6">
            <span className="text-[10px] px-3 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-mono font-bold tracking-[0.2em] uppercase leading-none">Simulation_Library // Filter_Active</span>
            <div className="h-px bg-white/5 w-32"></div>
          </div>
          <div className="flex gap-4">
            {["All", "Historical", "Nature", "Sacred", "Modern"].map((cat) => (
              <button 
                key={cat}
                className={`px-6 py-2 text-[10px] font-black uppercase tracking-widest border transition-all ${cat === 'All' ? 'bg-cyan-500 border-cyan-400 text-black' : 'border-white/10 text-slate-500 hover:border-cyan-500/50 hover:text-white'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="hidden xl:flex items-center gap-6 p-4 border border-white/5 bg-white/[0.02]">
           <div className="flex flex-col gap-1">
              <span className="text-[8px] font-mono text-slate-600 uppercase tracking-widest">Library_LOD</span>
              <span className="text-xs font-mono text-cyan-400">MAX_ULTRA</span>
           </div>
           <div className="w-px h-6 bg-white/10"></div>
           <div className="flex flex-col gap-1">
              <span className="text-[8px] font-mono text-slate-600 uppercase tracking-widest">Sort_Order</span>
              <span className="text-xs font-mono text-white">RELIANCE_DESC</span>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {experiences.length === 0 ? (
          <div className="col-span-full py-24 text-center hud-glass border-dashed italic text-slate-600 font-mono text-sm tracking-widest">
            SCANNING FOR ACTIVE SIMULATION STREAMS...
          </div>
        ) : (
          experiences.map((exp, index) => {
            const locked = exp.levelRequired === 'premium' && !isPremium;
            return (
              <motion.div
                key={exp.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                className="group relative bg-[#050507] border border-hud-border rounded-none overflow-hidden hover:border-cyan-500/50 transition-all corner-accents"
              >
                <div className="aspect-video relative overflow-hidden">
                  <img 
                    src={exp.thumbnailUrl || "/api/placeholder/400/225"} 
                    alt={exp.title}
                    className={`w-full h-full object-cover transition-transform duration-1000 ${locked ? 'grayscale blur-[6px] opacity-30' : 'opacity-70 group-hover:scale-110'}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#020203] via-transparent to-transparent opacity-90"></div>
                  
                  {locked ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
                      <div className="w-12 h-12 border border-white/20 flex items-center justify-center bg-white/5">
                        <Lock className="text-white/40" size={20} />
                      </div>
                      <p className="mt-4 text-[10px] font-mono font-bold uppercase tracking-[0.4em] text-white/40">Access Denied</p>
                    </div>
                  ) : (
                    <Link 
                      to={`/experience/${exp.id}`}
                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all bg-cyan-950/40 backdrop-blur-[2px]"
                    >
                      <div className="bg-cyan-500 p-6 rounded-none shadow-[0_0_30px_rgba(34,211,238,0.5)] transform translate-y-4 group-hover:translate-y-0 transition-transform corner-accents">
                        <Play className="text-white fill-white" size={24} />
                      </div>
                    </Link>
                  )}
                </div>

                <div className="p-8">
                  <div className="flex justify-between items-start mb-6">
                    <h3 className="text-xl font-display font-bold tracking-tight text-white uppercase group-hover:text-cyan-400 transition-colors">{exp.title}</h3>
                    {exp.levelRequired === 'premium' && (
                      <span className="px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[9px] font-mono font-bold uppercase tracking-[0.2em] leading-none">PREMIUM</span>
                    )}
                  </div>
                  <p className="text-[12px] text-slate-500 line-clamp-2 mb-8 font-light italic leading-relaxed">{exp.description}</p>
                  
                  <div className="flex items-center gap-5 pt-6 border-t border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-1.5 h-1.5 bg-cyan-400 cyan-glow animate-pulse"></div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">
                        {exp.type === 'google-earth' ? 'TERRAIN_EXTRUDED' : 'VR_LINK_ACTIVE'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-400 ml-auto">
                      <Star size={10} className="text-cyan-400 fill-cyan-400" />
                      <span className="text-xs font-mono font-bold text-white tracking-widest">4.9</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      <FeedbackSection />

      {/* System Health Ticker */}
      <div className="mt-24 pt-8 border-t border-white/5 flex flex-wrap justify-between items-center gap-12 opacity-40 hover:opacity-100 transition-opacity duration-700">
         <div className="flex gap-10">
            <div className="flex flex-col">
               <span className="text-[7px] font-mono text-slate-600 uppercase tracking-widest">Buffer_LOD</span>
               <span className="text-[10px] font-mono text-white">4.2GB/8.0GB_ALLOCATED</span>
            </div>
            <div className="flex flex-col">
               <span className="text-[7px] font-mono text-slate-600 uppercase tracking-widest">Kernel_Uptime</span>
               <span className="text-[10px] font-mono text-white">412:12:04:12</span>
            </div>
         </div>
         <div className="flex-grow flex justify-center">
            <div className="flex items-center gap-6">
                {[...Array(20)].map((_, i) => (
                    <motion.div 
                        key={i} 
                        animate={{ height: [4, 12, 4], opacity: [0.2, 0.5, 0.2] }}
                        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
                        className="w-[2px] bg-cyan-500" 
                    />
                ))}
            </div>
         </div>
         <div className="flex flex-col items-end">
            <span className="text-[7px] font-mono text-slate-600 uppercase tracking-widest leading-none mb-1">Auth_Level</span>
            <span className="text-[10px] font-mono text-cyan-400 font-bold tracking-widest">{isPremium ? 'ACCESS_UNRESTRICTED' : 'LIMITED_OBSERVER'}</span>
         </div>
      </div>

      <ProfileSettings 
        isOpen={isProfileOpen} 
        onClose={() => setIsProfileOpen(false)} 
        user={{
            uid: auth.currentUser?.uid || '',
            displayName: userProfile?.displayName || '',
            photoURL: userProfile?.photoURL || '',
            email: auth.currentUser?.email || ''
        }}
      />

      <AIChatGuide userDisplayName={userProfile?.displayName} />
      <WelcomeNarrator userDisplayName={userProfile?.displayName} />
    </div>
    </PayPalScriptProvider>
  );
}
