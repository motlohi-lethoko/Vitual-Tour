import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, Volume2, VolumeX, History, MapPin, ArrowRight } from "lucide-react";
import { GoogleGenAI } from "@google/genai";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { Link } from "react-router-dom";

interface WelcomeNarratorProps {
  userDisplayName?: string;
}

export default function WelcomeNarrator({ userDisplayName = "Explorer" }: WelcomeNarratorProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [narration, setNarration] = useState("");
  const [recommendation, setRecommendation] = useState<{ name: string; path: string } | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [historySummary, setHistorySummary] = useState<string>("");

  useEffect(() => {
    async function fetchUserIntelligence() {
      const user = auth.currentUser;
      if (!user) return;

      const q = query(
        collection(db, `users/${user.uid}/activities`),
        orderBy("timestamp", "desc"),
        limit(5)
      );
      
      const snapshot = await getDocs(q);
      const activities = snapshot.docs.map(doc => doc.data());
      
      if (activities.length > 0) {
        const lastSector = activities[0].sector;
        setHistorySummary(`I see you have been exploring ${lastSector}. `);
        
        // Intelligence: Suggest next logical step
        if (lastSector === "Thaba-Bosiu_Alpha" && activities[0].action === "SECTOR_ENTER") {
            setRecommendation({ name: "Sacred Peaks Ascent", path: "/experience/sacred-peaks" });
        } else {
            setRecommendation({ name: "Virtual Tour Hub", path: "/virtual-tour" });
        }
      } else {
        setHistorySummary("This is your first entry into the cultural manifest. ");
        setRecommendation({ name: "Thaba-Bosiu Virtual Tour", path: "/virtual-tour" });
      }
      
      setIsVisible(true);
    }

    fetchUserIntelligence();
  }, []);

  useEffect(() => {
    if (isVisible && !narration) {
      generateWelcomeNarration();
    }
  }, [isVisible, narration]);

  const generateWelcomeNarration = async () => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      const prompt = `
        You are the 'Sage of Thaba-Bosiu', a wise historical storyteller from Lesotho.
        User name: ${userDisplayName}.
        User history summary: ${historySummary}.
        Your goal is to welcome the user back to the 'Quest of Legends' platform.
        You must speak in 'African English' - use a warm, rhythmic, narrative tone typical of Southern African elders. 
        Incorporate Basotho cultural flavor. Use terms like 'Dumelang', 'Morena', or 'my child' (if appropriate) or 'noble traveler'.
        Mention Thaba-Bosiu as the 'Mountain of the Night' and its significance (how it grew at night to protect the people).
        Keep it around 3-4 sentences. 
        End with a wise proverb or a welcoming blessing.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt
      });
      
      const text = response.text || `Dumelang, ${userDisplayName}. Welcome back to the heights. The ancestors watch over your journey through the cultural manifest.`;
      setNarration(text);
      
      if (!isMuted) {
        speak(text);
      }
    } catch (error) {
      console.error("Narration Generation Error:", error);
      setNarration(`Dumelang, ${userDisplayName}. Welcome back to the heights. The ancestors watch over your journey through the cultural manifest.`);
    }
  };

  const speak = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9; // Slower for narrative feel
    utterance.pitch = 1.0;
    
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => (v.lang.startsWith("en-ZA") || v.lang.startsWith("en-GB")) && v.name.includes("Male"));
    if (preferredVoice) utterance.voice = preferredVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  if (!isVisible || !narration) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-10 left-10 z-[300] max-w-md w-full"
      >
        <div className="hud-glass bg-black/90 p-6 border-cyan-500/40 relative overflow-hidden group">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.1),transparent)]" />
          
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 border border-cyan-500/30 flex items-center justify-center bg-cyan-500/10">
                <Sparkles className={`text-cyan-400 ${isSpeaking ? 'animate-spin' : ''}`} size={20} />
              </div>
              <div>
                <p className="text-[8px] font-mono text-cyan-500 uppercase tracking-widest">Intelligence_Sync</p>
                <h4 className="text-sm font-display font-black text-white uppercase tracking-tighter">Sage_of_Thaba_Bosiu</h4>
              </div>
            </div>
            <button 
                onClick={() => setIsMuted(!isMuted)}
                className="text-slate-500 hover:text-white transition-colors"
            >
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>

          <div className="relative z-10 mb-6">
            <p className="text-xs text-slate-300 italic leading-relaxed font-serif tracking-wide border-l-2 border-cyan-500/20 pl-4 py-1">
              "{narration}"
            </p>
          </div>

          <div className="relative z-10 pt-4 border-t border-white/5">
             <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                <History size={12} /> Predictive_Pathing:
             </p>
             {recommendation && (
                <Link 
                    to={recommendation.path}
                    className="flex items-center justify-between p-3 bg-cyan-500/5 border border-cyan-500/20 hover:bg-cyan-500/10 transition-all group/rec"
                >
                    <div className="flex items-center gap-3">
                        <MapPin size={14} className="text-cyan-400" />
                        <span className="text-[11px] font-display font-bold text-white uppercase tracking-tight">{recommendation.name}</span>
                    </div>
                    <ArrowRight size={14} className="text-cyan-500 group-hover/rec:translate-x-1 transition-transform" />
                </Link>
             )}
          </div>

          <button 
            onClick={() => setIsVisible(false)}
            className="absolute top-2 right-2 text-white/20 hover:text-white transition-colors p-2"
          >
            <VolumeX size={14} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
