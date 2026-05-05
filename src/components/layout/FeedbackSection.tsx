import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Star, Send, Loader2, User, Quote, Activity } from 'lucide-react';
import { collection, addDoc, serverTimestamp, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../../lib/firebase';

interface Feedback {
    id: string;
    userId: string;
    userName: string;
    userPhoto: string;
    comment: string;
    rating: number;
    createdAt: any;
}

export default function FeedbackSection() {
    const [messages, setMessages] = useState<Feedback[]>([]);
    const [newComment, setNewComment] = useState('');
    const [rating, setRating] = useState(5);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFeedback = async () => {
            try {
                const q = query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(10));
                const snapshot = await getDocs(q);
                const feedbackData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                } as Feedback));
                setMessages(feedbackData);
            } catch (error) {
                handleFirestoreError(error, OperationType.LIST, 'feedback');
            } finally {
                setLoading(false);
            }
        };

        fetchFeedback();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setIsSubmitting(true);
        try {
            await addDoc(collection(db, 'feedback'), {
                userId: auth.currentUser?.uid,
                userName: auth.currentUser?.displayName || 'Explorer',
                userPhoto: auth.currentUser?.photoURL || '',
                comment: newComment,
                rating: rating,
                createdAt: serverTimestamp()
            });
            setNewComment('');
            setRating(5);
        } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, 'feedback');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="mb-24">
            <div className="flex items-center gap-4 mb-12">
                <span className="text-[10px] px-3 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-mono font-bold tracking-[0.2em] uppercase leading-none flex items-center gap-2">
                  <MessageSquare size={12} /> Community_Metadata_Loop
                </span>
                <div className="h-px bg-white/5 flex-grow"></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Left: Feed */}
                <div className="lg:col-span-8 space-y-8">
                    {loading ? (
                        <div className="flex justify-center py-20">
                            <Loader2 size={32} className="animate-spin text-cyan-500/30" />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <AnimatePresence mode="popLayout">
                                {messages.map((feedback, i) => (
                                    <motion.div 
                                        key={feedback.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.1 }}
                                        className="hud-glass p-6 border-white/5 relative group hover:border-cyan-500/30 transition-all bg-[#08080a]/40"
                                    >
                                        <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-30 transition-opacity">
                                            <Quote size={24} className="text-cyan-500" />
                                        </div>

                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-10 h-10 border border-white/10 overflow-hidden bg-white/5">
                                                {feedback.userPhoto ? (
                                                    <img src={feedback.userPhoto} alt={feedback.userName} className="w-full h-full object-cover grayscale brightness-125" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-700">
                                                        <User size={18} />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-mono font-bold text-white uppercase tracking-widest">{feedback.userName}</span>
                                                <div className="flex gap-1 mt-1">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star 
                                                            key={i} 
                                                            size={8} 
                                                            className={i < feedback.rating ? "text-cyan-400 fill-cyan-400" : "text-white/10"} 
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        <p className="text-[11px] text-slate-400 italic leading-relaxed font-light mb-4 line-clamp-3">
                                            "{feedback.comment}"
                                        </p>
                                        
                                        <div className="flex justify-between items-center text-[7px] font-mono text-slate-600 uppercase tracking-[0.2em]">
                                            <span>Spatial_Verify_Success</span>
                                            <span>Link_Active</span>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </div>

                {/* Right: Submit Feedback */}
                <div className="lg:col-span-4">
                    <div className="hud-glass p-8 border-white/5 corner-accents bg-[#050507]">
                        <div className="flex items-center gap-3 mb-8">
                            <Activity size={14} className="text-cyan-500 animate-pulse" />
                            <h3 className="text-[10px] font-mono font-black text-white uppercase tracking-[0.4em]">Transmit_Feedback</h3>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <div className="flex justify-between items-center mb-3">
                                    <label className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Sentiment_Index</label>
                                    <div className="flex gap-2">
                                        {[1,2,3,4,5].map((s) => (
                                            <button 
                                                key={s}
                                                type="button"
                                                onClick={() => setRating(s)}
                                                className={`transition-all ${rating >= s ? 'text-cyan-400 scale-110' : 'text-white/10'}`}
                                            >
                                                <Star size={14} className={rating >= s ? 'fill-current' : ''} />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="w-full h-[1px] bg-white/5 relative mb-8">
                                    <motion.div 
                                        animate={{ width: `${(rating / 5) * 100}%` }}
                                        className="absolute left-0 top-0 h-full bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Data_Stream_Buffer</label>
                                <textarea 
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    placeholder="Enter transmission data..."
                                    className="w-full bg-white/5 border border-white/10 p-4 text-xs font-mono text-white focus:border-cyan-500 outline-none transition-all min-h-[120px] resize-none placeholder:text-slate-800"
                                    required
                                />
                            </div>

                            <button 
                                type="submit"
                                disabled={isSubmitting || !newComment.trim()}
                                className="w-full py-4 bg-cyan-500 text-black text-[10px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-3 group disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <>
                                        <Send size={14} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                                        Initialize_Transmission
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
}
