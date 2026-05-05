import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, collection, addDoc, serverTimestamp, onSnapshot, query, orderBy, limit, setDoc, getDocs, where } from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType, rewardXP, completeQuest } from "../lib/firebase";
import { askTourGuide } from "../lib/gemini";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { Send, Bot, User, ArrowLeft, Star, MessageSquare, Info, Maximize2, Calendar } from "lucide-react";
import VRControls from "../components/vr/VRControls";
import BookingPanel from "../components/BookingPanel";

interface Experience {
  id: string;
  title: string;
  description: string;
  unityUrl: string;
  thumbnailUrl?: string;
  levelRequired?: 'free' | 'premium';
  type?: 'unity' | 'google-earth';
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: any;
}

export default function ExperienceView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [experience, setExperience] = useState<Experience | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;

    const fetchExp = async () => {
      try {
        const docRef = doc(db, "experiences", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setExperience({ id: docSnap.id, ...docSnap.data() } as Experience);
          
          // Log interaction for AI tracking
          await setDoc(doc(db, "users", auth.currentUser!.uid), {
              preferredLocations: [docSnap.data().title] // Simplified: just add current as preferred
          }, { merge: true });

          // Visit Reward
          await rewardXP(auth.currentUser!.uid, 50);

          // Check for Visit Quest
          const questsQ = query(collection(db, "quests"), where("targetExperienceId", "==", id), where("type", "==", "visit"));
          const questSnap = await getDocs(questsQ);
          if (!questSnap.empty) {
              const questDoc = questSnap.docs[0];
              await completeQuest(auth.currentUser!.uid, questDoc.id, questDoc.data().xpReward);
          }
          
          // Initial greeting from AI
          setMessages([{
              id: 'welcome',
              role: 'assistant',
              text: `Welcome to **${docSnap.data().title}**! I am your AI Tour Guide. This location is one of the most beautiful in Lesotho. What would you like to know about it?`,
              timestamp: new Date()
          }]);
        } else {
          navigate("/dashboard");
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `experiences/${id}`);
      }
    };

    fetchExp();
  }, [id, navigate]);

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const aiResponse = await askTourGuide(input, experience?.title);
    
    // Chat Reward
    await rewardXP(auth.currentUser!.uid, 20);

    // Specific Quest Check: Cultural Envoy
    if (input.toLowerCase().includes("founder") || input.toLowerCase().includes("moshoeshoe")) {
        await completeQuest(auth.currentUser!.uid, "cultural-envoy", 300);
    }
    
    const botMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      text: aiResponse || "I'm contemplating the beauty of the Maloti mountains...",
      timestamp: new Date()
    };

    setMessages(prev => [...prev, botMsg]);
    setIsTyping(false);
  };

  if (!experience) return <div className="h-screen bg-black flex items-center justify-center">PREPARING EXPEDITION...</div>;

  return (
    <div className="h-[calc(100vh-70px)] flex flex-col md:flex-row overflow-hidden bg-black">
      {/* 3D Viewport Area */}
      <div className="flex-grow relative bg-[#0a0a0a] group">
        {/* VR HUD Overlay */}
        <VRControls 
            locationName={experience.title}
            coordinates={experience.type === 'google-earth' ? "29°21'04.3\"S 27°40'30.8\"E" : "SPATIAL_LOCK_ACTIVE"}
            onControlChange={(type, value) => {
                console.log(`VR CONTROL UPDATED: ${type} -> ${value}`);
            }}
        />

        {/* Primary Controls */}
        <div className="absolute top-6 left-6 z-50 flex flex-col md:flex-row gap-4 pointer-events-auto">
            <div className="flex items-center gap-4">
                <button 
                    onClick={() => navigate("/dashboard")}
                    className="flex items-center gap-3 px-6 py-3 bg-black/70 backdrop-blur-md border border-white/10 text-white font-display font-black text-[10px] uppercase tracking-[0.2em] hover:bg-cyan-500 hover:border-cyan-400 transition-all corner-accents group"
                    title="Return to Experience Map"
                >
                    <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                    <span>Return to Map</span>
                </button>
                <img src="https://upload.wikimedia.org/wikipedia/commons/4/4a/Flag_of_Lesotho.svg" alt="Lesotho Flag" className="w-8 h-auto opacity-60 border border-white/10" />
            </div>
            <div className="flex gap-4">
                <button 
                    onClick={() => setShowInfo(!showInfo)}
                    className={`p-3 backdrop-blur-md border rounded-none transition-all corner-accents ${showInfo ? 'bg-cyan-500 border-cyan-400 text-white' : 'bg-black/70 border-white/10 text-slate-400 hover:text-white'}`}
                    title="Location Intelligence"
                >
                    <Info size={20} />
                </button>
                <button 
                    onClick={() => setIsBookingOpen(true)}
                    className="flex items-center gap-3 px-6 py-3 bg-cyan-600 border border-cyan-400 text-white font-display font-black text-[10px] uppercase tracking-[0.2em] hover:bg-cyan-400 transition-all corner-accents group shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                    title="Schedule Immersive Tour"
                >
                    <Calendar size={16} />
                    <span>Book This Tour</span>
                </button>
            </div>
        </div>

        {/* The Actual Unity Model would be loaded here as an Iframe */}
        <div className="w-full h-full flex flex-col items-center justify-center relative">
            {experience?.type === 'google-earth' ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-10 text-center bg-[#020203]">
                <div className="w-24 h-24 bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-8 cyan-glow corner-accents">
                  <span className="text-5xl">🌍</span>
                </div>
                <h2 className="text-4xl font-display font-black text-white uppercase tracking-tighter mb-4">Google Earth Immersive</h2>
                <p className="text-slate-400 max-w-md mb-10 font-light leading-relaxed">
                  Redirecting to the photorealistic 3D simulation of <span className="text-cyan-400 font-bold">{experience.title}</span>. 
                  The fly-over feature includes high-resolution terrain extrusion and cultural markers.
                </p>
                <a 
                  href={experience.unityUrl} 
                  target="_blank" 
                  rel="no-referrer"
                  className="px-10 py-5 bg-cyan-600 text-white font-black text-xs uppercase tracking-[0.3em] cyan-glow corner-accents hover:bg-cyan-400 transition-all"
                >
                  Initialize Immersion
                </a>
                <div className="mt-12 flex items-center gap-6 opacity-30">
                    <span className="text-[10px] font-mono uppercase tracking-widest leading-none">Terrain 4K</span>
                    <div className="w-1 h-1 bg-white rounded-full"></div>
                    <span className="text-[10px] font-mono uppercase tracking-widest leading-none">Extrusion v2.0</span>
                    <div className="w-1 h-1 bg-white rounded-full"></div>
                    <span className="text-[10px] font-mono uppercase tracking-widest leading-none">3D Mesh Active</span>
                </div>
              </div>
            ) : experience.unityUrl ? (
                <iframe 
                    src={experience.unityUrl} 
                    className="w-full h-full border-none shadow-inner"
                    allow="camera; microphone; geolocation"
                    title={experience.title}
                />
            ) : (
                <div className="flex flex-col items-center gap-4 text-white/20">
                    <Maximize2 size={64} className="animate-pulse" />
                    <p className="font-mono text-sm uppercase tracking-tight">Unity WebGL Content Loading...</p>
                    <p className="text-[10px] max-w-xs text-center px-10">Note: In a production environment, this would be the actual interactive build.</p>
                </div>
            )}
        </div>

        <AnimatePresence>
            {showInfo && (
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="absolute top-20 left-4 max-w-xs bg-black/80 backdrop-blur-md border border-white/10 rounded-2xl p-6 z-10 shadow-2xl"
                >
                    <h2 className="text-xl font-bold mb-2 text-blue-400 uppercase tracking-tighter">{experience.title}</h2>
                    <p className="text-sm text-white/60 leading-relaxed italic">{experience.description}</p>
                </motion.div>
            )}
        </AnimatePresence>

        <div className="absolute bottom-4 left-4 z-10">
            <div className="bg-black/60 backdrop-blur-md rounded-full border border-white/20 px-4 py-2 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">Live Immersive Link Active</span>
            </div>
        </div>
      </div>

      {/* AI Tour Guide Sidebar */}
      <div className="w-full md:w-[480px] bg-[#050507] border-l border-white/5 flex flex-col relative z-20 shadow-[0_0_100px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Background Decorative Grids */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none"></div>
        <div className="absolute inset-0 scanline opacity-5"></div>

        <div className="p-10 border-b border-white/5 bg-black/60 relative corner-accents">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-6">
                    <div className="relative group">
                        <div className="absolute inset-0 bg-cyan-500 rounded-none blur-xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
                        <div className="w-16 h-16 bg-black border border-cyan-500/40 flex items-center justify-center relative cyan-glow overflow-hidden">
                            <Bot size={32} className="text-cyan-400 group-hover:scale-110 transition-transform" />
                            <div className="absolute bottom-0 left-0 w-full h-1 bg-cyan-500 animate-pulse"></div>
                        </div>
                    </div>
                    <div>
                        <h3 className="font-display font-black text-2xl text-white uppercase tracking-tighter leading-none mb-2">Tour-Guide AI</h3>
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 cyan-glow animate-pulse"></div>
                            <p className="text-[10px] text-cyan-400/60 font-mono font-bold tracking-[0.3em] uppercase">Neural Architecture Link</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
                {[
                    { label: "Semantic", val: "94%" },
                    { label: "Stability", val: "MAX" },
                    { label: "Latency", val: "0.02ms" }
                ].map((stat, i) => (
                    <div key={i} className="p-3 bg-white/5 border border-white/5 relative">
                        <p className="text-[8px] text-slate-500 uppercase tracking-widest mb-1">{stat.label}</p>
                        <p className="text-xs font-mono font-bold text-white tracking-widest">{stat.val}</p>
                    </div>
                ))}
            </div>
        </div>

        <div 
            ref={scrollRef}
            className="flex-grow overflow-y-auto p-10 space-y-10 scroll-smooth custom-scrollbar relative"
        >
            {messages.map((msg) => (
                <div 
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                    <div className="flex items-center gap-3 mb-3">
                        <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                            {msg.role === 'user' ? 'Local_Identity' : 'Oracle_Node'}
                        </span>
                        <div className={`w-8 h-px ${msg.role === 'user' ? 'bg-gradient-to-l' : 'bg-gradient-to-r'} from-cyan-500/40 to-transparent`}></div>
                    </div>
                    
                    <div className={`relative max-w-[92%] p-6 ${
                        msg.role === 'user' 
                        ? 'bg-cyan-500/5 border border-cyan-500/30 text-white corner-accents' 
                        : 'bg-white/5 border border-white/10 text-slate-300 font-light'
                    }`}>
                        <div className="markdown-body prose prose-invert prose-sm">
                            <ReactMarkdown>{msg.text}</ReactMarkdown>
                        </div>
                    </div>
                </div>
            ))}
            {isTyping && (
                <div className="flex flex-col items-start">
                    <div className="flex items-center gap-3 mb-3">
                        <span className="text-[8px] font-mono font-bold text-cyan-400 uppercase tracking-widest">Processing</span>
                        <div className="w-8 h-px bg-gradient-to-r from-cyan-500/40 to-transparent"></div>
                    </div>
                    <div className="bg-white/5 border border-white/5 p-6 flex gap-3 items-center">
                        <div className="flex gap-1">
                            <div className="w-1 h-3 bg-cyan-400/60 animate-[bounce_1s_infinite_100ms]"></div>
                            <div className="w-1 h-3 bg-cyan-400/60 animate-[bounce_1s_infinite_200ms]"></div>
                            <div className="w-1 h-3 bg-cyan-400/60 animate-[bounce_1s_infinite_300ms]"></div>
                        </div>
                        <span className="text-[10px] font-mono text-cyan-400/60 uppercase tracking-[0.2em]">Synthesizing response...</span>
                    </div>
                </div>
            )}
        </div>

        <div className="p-10 border-t border-white/5 bg-black/40 relative">
            <form 
                onSubmit={handleSendMessage}
                className="relative"
            >
                <div className="absolute -top-3 left-6 px-2 bg-black text-[8px] font-mono text-slate-600 uppercase tracking-widest">Command_Input</div>
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Enter query for Tour-Guide..."
                    className="w-full bg-transparent border border-white/10 py-6 pl-8 pr-20 text-sm focus:outline-none focus:border-cyan-500/50 transition-colors placeholder:text-slate-700 font-mono text-white"
                />
                <button 
                    type="submit"
                    disabled={!input.trim() || isTyping}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-cyan-500 text-black hover:bg-white transition-all disabled:opacity-20"
                >
                    <Send size={18} />
                </button>
            </form>
            <div className="flex items-center justify-between mt-8 opacity-40">
                <div className="flex gap-4">
                    <div className="w-1 h-1 bg-white"></div>
                    <div className="w-1 h-1 bg-white"></div>
                    <div className="w-1 h-1 bg-white"></div>
                </div>
                <span className="text-[8px] font-mono text-slate-500 uppercase tracking-[0.5em] leading-none">Metaverse Tour // Cultural_Link</span>
            </div>
        </div>
      </div>

      <BookingPanel 
        isOpen={isBookingOpen} 
        onClose={() => setIsBookingOpen(false)} 
        experienceId={experience.id} 
        experienceTitle={experience.title} 
      />
    </div>
  );
}
