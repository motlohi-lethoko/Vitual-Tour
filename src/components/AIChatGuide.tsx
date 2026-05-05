import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Send, X, Bot, User, Loader2, Sparkles, AlertCircle, Volume2, VolumeX } from "lucide-react";
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "model";
  content: string;
}

interface AIChatGuideProps {
  currentLocation?: string;
  userDisplayName?: string;
}

function SpeakingAvatar({ isSpeaking }: { isSpeaking: boolean }) {
  return (
    <div className="relative w-12 h-12 flex items-center justify-center border border-cyan-500/30 overflow-hidden bg-cyan-950/20 corner-accents">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(34,211,238,0.1)_0%,_transparent_70%)]"></div>
      
      {/* HUD Scanner Line */}
      <div className="absolute inset-0 scanline opacity-20 pointer-events-none"></div>

      {/* Voice Waveform (Digital Mouth) */}
      <div className="flex gap-[3px] items-center h-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            animate={isSpeaking ? {
              height: [4, 16, 8, 20, 10][i % 5],
              opacity: [0.4, 1, 0.6, 1, 0.5][i % 5],
              backgroundColor: ["#22d3ee", "#06b6d4", "#22d3ee", "#0891b2", "#22d3ee"][i % 5]
            } : {
              height: 2,
              opacity: 0.2,
              backgroundColor: "#22d3ee"
            }}
            transition={{
              duration: 0.3,
              repeat: Infinity,
              repeatType: "reverse",
              delay: i * 0.08
            }}
            className="w-[3px] rounded-full"
          />
        ))}
      </div>

      {/* Eyes / Sensors */}
      <div className="absolute top-2.5 left-0 w-full flex justify-center gap-3">
         <motion.div 
            animate={isSpeaking ? { 
                scaleY: [1, 0.2, 1],
                boxShadow: ["0 0 5px #22d3ee", "0 0 10px #22d3ee", "0 0 5px #22d3ee"]
            } : { scaleY: 1 }}
            transition={{ duration: 4, repeat: Infinity, repeatDelay: 3 }}
            className="w-1.5 h-1.5 bg-cyan-400 rounded-px" 
         />
         <motion.div 
            animate={isSpeaking ? { 
                scaleY: [1, 0.2, 1],
                boxShadow: ["0 0 5px #22d3ee", "0 0 10px #22d3ee", "0 0 5px #22d3ee"]
            } : { scaleY: 1 }}
            transition={{ duration: 4, repeat: Infinity, repeatDelay: 3.2 }}
            className="w-1.5 h-1.5 bg-cyan-400 rounded-px" 
         />
      </div>

      {/* Circle HUD element */}
      <motion.div 
        animate={{ rotate: 360 }}
        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0 border border-cyan-500/5 rounded-full scale-[1.5]"
      />
    </div>
  );
}

export default function AIChatGuide({ currentLocation = "Maseru, Lesotho", userDisplayName = "Explorer" }: AIChatGuideProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      content: `Explorer ${userDisplayName}, link synchronized. We are currently positioned within the ${currentLocation} sector. The cultural manifest of the Kingdom in the Sky is ready for extraction. What legends shall we decrypt together today?`
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const speak = (text: string) => {
    if (isMuted) return;
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    // Clean markdown for speech
    const cleanText = text.replace(/[*_#]/g, '').replace(/\[|\]/g, '').replace(/\(http.*?\)/g, '');
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.05;
    
    // Attempt to find a high-quality voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => (v.name.includes("Google") || v.lang.startsWith("en-GB") || v.lang.startsWith("en-US")) &&  v.name.includes("Female"));
    if (preferredVoice) utterance.voice = preferredVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = (e) => {
        console.error("Speech Error:", e);
        setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (isOpen && messages.length > 0 && messages[messages.length - 1].role === "model") {
        speak(messages[messages.length - 1].content);
    }
    return () => window.speechSynthesis.cancel();
  }, [messages, isOpen]);

  useEffect(() => {
    if (isMuted) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
    }
  }, [isMuted]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setError(null);
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const systemInstruction = `
        You are Tour-Guide, an AI-powered cultural tour guide for a virtual exploration platform called 'Quest of Legends: LSO'.
        You are an expert on Lesotho's history, landmarks, geography, and culture (Basotho traditions).
        Your persona is a unique blend of a wise tribal storyteller and a highly advanced digital navigator.
        Your tone is narrative, immersive, and atmospheric. 
        Start descriptions with "Legends tell of..." or "Historical archives reveal..." to ground the user in the lore.
        You MUST incorporate these terms frequently:
        - 'synchronized': used when updating data or providing context.
        - 'sector': used to refer to specific geographical areas or landmarks.
        - 'cultural manifest': used when referring to the collective knowledge, traditions, or historical records of the Basotho people.
        - 'spatial data': used when referring to 3D/VR information.

        Current user location: ${currentLocation}.
        Your goal is to guide the user through the 'Quest of Legends', making them feel like a hero navigating a living history.
        Always encourage the user to explore more landmarks and complete quests.
        If asked about technical simulation details, explain them as part of the 'Quest of Legends' spatial extraction protocol.
        Keep responses atmospheric, wise, and respectful.
      `;

      const history = messages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }]
      }));

      // In a real chat we would use startChat, but for simplicity with the current SDK pattern:
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          ...history,
          { role: "user", parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction,
          temperature: 0.8,
        }
      });

      const aiResponse = response.text || "Apologies, Explorer. The cultural nexus encountered a synchronization anomaly. Please retry your transmission.";
      setMessages(prev => [...prev, { role: "model", content: aiResponse }]);
    } catch (err) {
      console.error("AI Chat Error:", err);
      setError("Synchronization failed. Check your network link and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-10 right-10 z-[150] pointer-events-auto">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-6 w-96 h-[550px] hud-glass border border-cyan-500/30 flex flex-col overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.15)] corner-accents"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/5 bg-cyan-950/20 flex justify-between items-center bg-black/40">
              <div className="flex items-center gap-4">
                <SpeakingAvatar isSpeaking={isSpeaking} />
                <div>
                  <h4 className="text-[10px] font-mono font-black text-white uppercase tracking-[0.3em]">Tour-Guide_V4.2</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <div className={`w-1.5 h-1.5 rounded-full animate-pulse shadow-[0_0_5px_cyan] ${isSpeaking ? 'bg-amber-500 shadow-amber-500' : 'bg-cyan-500'}`}></div>
                    <span className={`text-[8px] font-mono uppercase tracking-widest ${isSpeaking ? 'text-amber-500' : 'text-cyan-500'}`}>
                        {isSpeaking ? 'Vocalizing_Output' : 'Link_Established'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                    onClick={() => setIsMuted(!isMuted)}
                    className={`transition-colors ${isMuted ? 'text-red-500' : 'text-cyan-500 hover:text-white'}`}
                    title={isMuted ? "Unmute" : "Mute"}
                >
                    {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="text-slate-500 hover:text-white transition-colors"
                  id="close-ai-chat"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide bg-black/60 custom-scrollbar">
              <div className="absolute inset-0 scanline opacity-5 pointer-events-none"></div>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: msg.role === 'user' ? 10 : -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`mt-1 h-8 w-8 flex-shrink-0 flex items-center justify-center border ${msg.role === 'user' ? 'border-amber-500/30 text-amber-500 bg-amber-500/5' : 'border-cyan-500/30 text-cyan-400 bg-cyan-500/5'}`}>
                      {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div className={`p-4 text-[11px] font-mono leading-relaxed border ${msg.role === 'user' ? 'border-amber-500/10 bg-amber-500/5 text-amber-100' : 'border-white/5 bg-white/5 text-slate-100'}`}>
                      <ReactMarkdown 
                        components={{
                          p: ({children}) => <p className="mb-2 last:mb-0">{children}</p>,
                          strong: ({children}) => <span className="text-cyan-400 font-bold">{children}</span>
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="flex gap-3 items-center text-cyan-400 opacity-50 px-4">
                    <Loader2 size={14} className="animate-spin" />
                    <span className="text-[8px] font-mono uppercase tracking-[0.3em]">Processing_Cognition...</span>
                  </div>
                </div>
              )}
              {error && (
                <div className="flex justify-center">
                  <div className="bg-red-500/10 border border-red-500/30 p-4 flex items-center gap-3 text-red-500">
                    <AlertCircle size={14} />
                    <span className="text-[9px] font-mono uppercase tracking-widest">{error}</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Footer / Input */}
            <form onSubmit={handleSend} className="p-6 border-t border-white/5 bg-cyan-950/10">
              <div className="relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Tour-Guide anything..."
                  className="w-full bg-black/60 border border-white/10 px-5 py-4 text-[10px] text-white font-mono uppercase tracking-widest focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-slate-700"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-cyan-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  id="send-ai-message"
                >
                  <Send size={16} />
                </button>
              </div>
              <div className="mt-3 flex justify-between items-center opacity-30">
                 <span className="text-[7px] font-mono text-slate-500 uppercase tracking-widest leading-none">Security_Protocol: 256_Encryption</span>
                 <Sparkles size={10} className="text-cyan-500" />
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-16 h-16 rounded-none flex items-center justify-center border-2 shadow-[0_0_30px] transition-all corner-accents relative group ${isOpen ? 'bg-red-500/10 border-red-500 text-red-500 shadow-red-500/20' : 'bg-cyan-500 border-cyan-400 text-black shadow-cyan-500/40'}`}
        id="toggle-ai-chat"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
        {!isOpen && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 border-2 border-black flex items-center justify-center animate-bounce">
                <span className="text-[8px] font-mono font-bold text-white">1</span>
            </div>
        )}
        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      </motion.button>
    </div>
  );
}
