import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, Camera, Upload, Check, Loader2, Settings } from 'lucide-react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';

interface UserProfile {
    uid: string;
    displayName: string;
    photoURL: string;
    email: string;
}

interface ProfileSettingsProps {
    isOpen: boolean;
    onClose: () => void;
    user: UserProfile;
}

export default function ProfileSettings({ isOpen, onClose, user }: ProfileSettingsProps) {
    const [name, setName] = useState(user.displayName || '');
    const [previewUrl, setPreviewUrl] = useState(user.photoURL || '');
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreviewUrl(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                displayName: name,
                photoURL: previewUrl,
                updatedAt: serverTimestamp()
            });
            setSaveSuccess(true);
            setTimeout(() => {
                setSaveSuccess(false);
                onClose();
            }, 1000);
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        } finally {
            setIsSaving(false);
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
                        className="absolute inset-0 bg-black/80 backdrop-blur-md"
                    />
                    
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="w-full max-w-md hud-glass border-white/10 relative overflow-hidden flex flex-col p-8 corner-accents bg-[#050507]"
                    >
                        <div className="flex justify-between items-center mb-8">
                            <div className="flex items-center gap-3">
                                <Settings size={18} className="text-cyan-500" />
                                <h2 className="text-xl font-display font-black text-white uppercase tracking-tighter transition-all">Identity_Settings</h2>
                            </div>
                            <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-8 flex-grow">
                            {/* Profile Image Section */}
                            <div className="flex flex-col items-center gap-6">
                                <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                                    <div className="w-32 h-32 rounded-none border border-white/10 overflow-hidden relative bg-white/5">
                                        {previewUrl ? (
                                            <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-700">
                                                <User size={48} />
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <Camera size={24} className="text-white" />
                                        </div>
                                    </div>
                                    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-cyan-500 flex items-center justify-center text-black">
                                        <Upload size={14} />
                                    </div>
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        className="hidden" 
                                        accept="image/*"
                                        onChange={handleImageChange}
                                    />
                                </div>
                                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Select_Visual_Avatar_Buffer</span>
                            </div>

                            {/* Name Input Section */}
                            <div className="space-y-4">
                                <label className="text-[10px] font-mono text-cyan-500 uppercase tracking-[0.4em] block">Full_Designation</label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 p-4 text-white font-mono focus:border-cyan-500 outline-none transition-all placeholder:text-slate-800"
                                        placeholder="Enter display name..."
                                    />
                                    <div className="absolute top-0 right-0 h-full flex items-center pr-4">
                                        <User size={16} className="text-slate-700" />
                                    </div>
                                </div>
                            </div>

                            {/* Email Read-only Section */}
                            <div className="space-y-4 opacity-50">
                                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-[0.4em] block">Account_Link</label>
                                <div className="p-4 bg-white/5 border border-white/5 text-slate-500 font-mono text-sm">
                                    {user.email}
                                </div>
                            </div>
                        </div>

                        <div className="mt-10 flex gap-4">
                            <button 
                                onClick={onClose}
                                className="flex-1 py-3 border border-white/10 text-white font-black uppercase text-[10px] tracking-widest hover:bg-white/5 transition-all"
                            >
                                Abort
                            </button>
                            <button 
                                onClick={handleSave}
                                disabled={isSaving || saveSuccess}
                                className={`flex-1 py-3 font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 ${saveSuccess ? 'bg-green-500 text-white' : 'bg-cyan-500 text-black hover:bg-white'}`}
                            >
                                {isSaving ? <Loader2 size={16} className="animate-spin" /> : saveSuccess ? <Check size={16} /> : 'Sync_Changes'}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
