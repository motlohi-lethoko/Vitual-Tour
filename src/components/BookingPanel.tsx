import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Clock, Check, Loader2, X, MapPin } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';

interface BookingPanelProps {
    isOpen: boolean;
    onClose: () => void;
    experienceId: string;
    experienceTitle: string;
}

export default function BookingPanel({ isOpen, onClose, experienceId, experienceTitle }: BookingPanelProps) {
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!date || !time || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const scheduledAt = new Date(`${date}T${time}`);
            
            await addDoc(collection(db, 'bookings'), {
                userId: auth.currentUser?.uid,
                experienceId,
                experienceTitle,
                scheduledAt: scheduledAt.toISOString(),
                status: 'pending',
                createdAt: serverTimestamp()
            });

            setSuccess(true);
            setTimeout(() => {
                setSuccess(false);
                onClose();
            }, 2000);
        } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, 'bookings');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/90 backdrop-blur-xl"
                    />
                    
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9, rotateX: 20 }}
                        animate={{ opacity: 1, scale: 1, rotateX: 0 }}
                        exit={{ opacity: 0, scale: 0.9, rotateX: 20 }}
                        className="w-full max-w-lg hud-glass border-cyan-500/30 relative overflow-hidden bg-black corner-accents p-12"
                    >
                        <div className="flex justify-between items-start mb-12">
                            <div>
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-[1px] bg-cyan-500 shadow-[0_0_10px_cyan]"></div>
                                    <span className="text-[10px] font-mono font-black text-cyan-400 uppercase tracking-[0.5em]">Logistics_Portal // Reserve_Experience</span>
                                </div>
                                <h2 className="text-4xl font-display font-black text-white uppercase tracking-tighter leading-none">Schedule <br/> <span className="text-cyan-400 italic">Immersive Link</span></h2>
                            </div>
                            <button onClick={onClose} className="p-2 bg-white/5 border border-white/10 text-slate-500 hover:text-white transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        {success ? (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="py-20 flex flex-col items-center text-center"
                            >
                                <div className="w-20 h-20 bg-cyan-500 flex items-center justify-center mb-8 cyan-glow">
                                    <Check size={40} className="text-black" />
                                </div>
                                <h3 className="text-2xl font-display font-black text-white uppercase tracking-tighter mb-4">Reservation Locked</h3>
                                <p className="text-slate-500 font-mono text-[10px] uppercase tracking-widest leading-relaxed max-w-sm">
                                    Spatial link confirmed for {experienceTitle}. <br/> Synchronization protocols initiated.
                                </p>
                            </motion.div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-10">
                                <div className="p-6 bg-white/5 border border-white/5 flex items-center gap-6">
                                    <div className="w-12 h-12 bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                                        <MapPin size={24} />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Target_Destination</p>
                                        <p className="text-lg font-display font-black text-white uppercase tracking-tight">{experienceTitle}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-4">
                                        <label className="text-[10px] font-mono text-cyan-500 uppercase tracking-[0.4em] block">Temporal_Date</label>
                                        <div className="relative">
                                            <input 
                                                type="date"
                                                required
                                                value={date}
                                                onChange={(e) => setDate(e.target.value)}
                                                className="w-full bg-white/5 border border-white/10 p-5 text-white font-mono focus:border-cyan-500 outline-none transition-all [color-scheme:dark]"
                                            />
                                            <Calendar size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 pointer-events-none" />
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="text-[10px] font-mono text-cyan-500 uppercase tracking-[0.4em] block">Temporal_Time</label>
                                        <div className="relative">
                                            <input 
                                                type="time"
                                                required
                                                value={time}
                                                onChange={(e) => setTime(e.target.value)}
                                                className="w-full bg-white/5 border border-white/10 p-5 text-white font-mono focus:border-cyan-500 outline-none transition-all [color-scheme:dark]"
                                            />
                                            <Clock size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700 pointer-events-none" />
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-8 flex flex-col gap-6">
                                    <button 
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full py-5 bg-cyan-500 text-black font-black uppercase text-xs tracking-[0.3em] hover:bg-white transition-all shadow-[0_0_30px_rgba(34,211,238,0.3)] flex items-center justify-center gap-4"
                                    >
                                        {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : 'Confirm_Reservation_Link'}
                                    </button>
                                    <p className="text-[8px] font-mono text-slate-700 uppercase tracking-widest text-center leading-relaxed">
                                        Note: Booking represents a localized priority queue for spatial rendering buffers. Standard latency expected during high-traffic cycles.
                                    </p>
                                </div>
                            </form>
                        )}

                        {/* Decorative background elements */}
                        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none"></div>
                        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent"></div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
