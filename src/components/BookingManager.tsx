import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Calendar, Clock, Trash2, CheckCircle2, AlertCircle, MapPin, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Booking {
    id: string;
    experienceId: string;
    experienceTitle: string;
    scheduledAt: string;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
    createdAt: any;
}

export default function BookingManager() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!auth.currentUser) return;

        const q = query(
            collection(db, 'bookings'),
            where('userId', '==', auth.currentUser.uid),
            orderBy('createdAt', 'desc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Booking));
            setBookings(data);
            setLoading(false);
        }, (error) => {
            handleFirestoreError(error, OperationType.LIST, 'bookings');
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleDelete = async (id: string) => {
        if (!window.confirm("Cancel this reservation?")) return;
        try {
            await deleteDoc(doc(db, 'bookings', id));
        } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, `bookings/${id}`);
        }
    };

    if (loading) return (
        <div className="py-20 flex items-center justify-center">
            <Loader2 className="animate-spin text-cyan-500" />
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between mb-8">
                <h3 className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-[0.4em] flex items-center gap-3">
                   <Calendar size={12} /> Scheduled_Immersions
                </h3>
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">{bookings.length} Total_Nodes</span>
            </div>

            <AnimatePresence mode='popLayout'>
                {bookings.length === 0 ? (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="py-12 border border-dashed border-white/5 text-center"
                    >
                        <p className="text-[10px] font-mono text-slate-700 uppercase tracking-widest">No active reservations detected in the temporal buffer.</p>
                    </motion.div>
                ) : (
                    bookings.map((booking) => (
                        <motion.div
                            key={booking.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="hud-glass p-6 border-white/5 flex flex-col md:flex-row items-center gap-8 group hover:border-cyan-500/30 transition-all bg-black/40 relative overflow-hidden"
                        >
                            <div className="absolute top-0 left-0 w-[2px] h-full bg-cyan-500 opacity-20 group-hover:opacity-100 transition-opacity"></div>
                            
                            <div className="w-full md:w-auto flex items-center gap-6">
                                <div className="w-14 h-14 bg-white/5 border border-white/10 flex items-center justify-center text-cyan-400 relative">
                                    <MapPin size={20} />
                                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-cyan-500 rounded-full flex items-center justify-center text-black">
                                        <div className="w-1 h-1 bg-white animate-ping"></div>
                                    </div>
                                </div>
                                <div className="flex flex-col">
                                    <h4 className="text-sm font-display font-black text-white uppercase tracking-tight mb-2 group-hover:text-cyan-400 transition-colors">
                                        {booking.experienceTitle}
                                    </h4>
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[9px] uppercase tracking-widest">
                                            <Calendar size={10} /> {new Date(booking.scheduledAt).toLocaleDateString()}
                                        </div>
                                        <div className="w-1 h-1 bg-white/10 rounded-full"></div>
                                        <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[9px] uppercase tracking-widest">
                                            <Clock size={10} /> {new Date(booking.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="hidden md:block h-10 w-px bg-white/5"></div>

                            <div className="flex-grow flex items-center gap-4">
                                <div className={`px-3 py-1 rounded-none border text-[8px] font-mono font-bold uppercase tracking-widest flex items-center gap-2 ${
                                    booking.status === 'confirmed' ? 'bg-green-500/10 border-green-500/30 text-green-400' : 
                                    booking.status === 'pending' ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' :
                                    'bg-slate-500/10 border-slate-500/30 text-slate-500'
                                }`}>
                                    {booking.status === 'confirmed' ? <CheckCircle2 size={8} /> : <AlertCircle size={8} />}
                                    {booking.status}
                                </div>
                                <span className="text-[10px] text-slate-700 font-mono italic flex-grow text-right pr-4">Ref: {booking.id.slice(0, 8)}</span>
                            </div>

                            <button 
                                onClick={() => handleDelete(booking.id)}
                                className="p-3 bg-red-500/10 border border-red-500/20 text-red-500/40 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all corner-accents group/del"
                                title="Abort Reservation"
                            >
                                <Trash2 size={16} className="group-hover/del:scale-110 transition-transform" />
                            </button>
                        </motion.div>
                    ))
                )}
            </AnimatePresence>
        </div>
    );
}
