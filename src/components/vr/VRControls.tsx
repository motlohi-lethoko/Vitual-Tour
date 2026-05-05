import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Move, Wind, Hand, MousePointer2, Map as MapIcon, Compass, Target, Crosshair } from 'lucide-react';

interface VRControlsProps {
    onControlChange?: (type: string, value: any) => void;
    locationName?: string;
    coordinates?: string;
    pointsOfInterest?: { id: string; title: string; x: number; y: number; type: string }[];
}

export default function VRControls({ 
    onControlChange, 
    locationName = "Unknown Zone", 
    coordinates = "0.0, 0.0",
    pointsOfInterest = [] 
}: VRControlsProps) {
    const [activeMode, setActiveMode] = useState<'move' | 'flight' | 'interact'>('move');
    const [movementType, setMovementType] = useState<'teleport' | 'smooth'>('teleport');
    const [interactionType, setInteractionType] = useState<'point' | 'grab'>('point');
    const [altitude, setAltitude] = useState(1240);
    const [showMiniMap, setShowMiniMap] = useState(true);

    const handleModeChange = (mode: 'move' | 'flight' | 'interact') => {
        setActiveMode(mode);
        onControlChange?.('mode', mode);
    };

    return (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 md:p-12 z-30">
            {/* Top HUD: Spatial awareness */}
            <div className="flex justify-between items-start">
                <motion.div 
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="flex flex-col gap-2"
                >
                    <div className="flex items-center gap-3 glass-morphism px-5 py-2.5 border-white/5 relative overflow-hidden group">
                        <div className="absolute inset-0 bg-cyan-500/5 animate-pulse"></div>
                        <div className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse shadow-[0_0_12px_cyan]"></div>
                        <span className="text-[11px] font-mono font-black text-white uppercase tracking-[0.4em]">{locationName}</span>
                    </div>
                    <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest pl-5 flex items-center gap-2">
                        <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                        COORD_LINK: <span className="text-slate-400">{coordinates}</span>
                    </div>
                </motion.div>

                <motion.div 
                    initial={{ x: 20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="flex gap-4"
                >
                     <div className="glass-morphism px-5 py-2.5 flex items-center gap-6 border-white/5 relative overflow-hidden">
                        <div className="absolute inset-0 bg-white/[0.02]"></div>
                        <div className="flex flex-col items-end relative z-10">
                            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest leading-none mb-1">Altitude</span>
                            <span className="text-sm font-mono font-black text-cyan-400 tabular-nums">{altitude}m</span>
                        </div>
                        <div className="w-px h-8 bg-white/10 relative z-10"></div>
                        <div className="flex flex-col items-end relative z-10">
                            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest leading-none mb-1">Velocity</span>
                            <span className="text-sm font-mono font-black text-cyan-400 tabular-nums">
                                {activeMode === 'flight' ? '42.5' : '0.0'} km/h
                            </span>
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Middle: Reticle / Interaction feedback */}
            <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
                <div className="relative">
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Crosshair size={32} className="text-cyan-500/20" />
                    </div>
                    <motion.div 
                        animate={{ 
                            scale: activeMode === 'interact' ? [1, 1.1, 1] : [1, 1.3, 1],
                            rotate: [0, 90, 180, 270, 360],
                            opacity: activeMode === 'interact' ? [0.4, 0.8, 0.4] : [0.1, 0.2, 0.1]
                        }}
                        transition={{ repeat: Infinity, duration: activeMode === 'interact' ? 2 : 10, ease: "linear" }}
                        className={`w-16 h-16 border rounded-full ${activeMode === 'interact' ? 'border-amber-500/40 border-dashed' : 'border-cyan-500/10'}`}
                    />
                    {activeMode === 'interact' && (
                        <motion.div 
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap bg-amber-500/10 border border-amber-500/40 px-3 py-1"
                        >
                            <span className="text-[8px] font-mono text-amber-500 font-bold uppercase tracking-widest">Target_Acquired</span>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* Bottom: Main Control Cluster */}
            <div className="flex justify-between items-end">
                {/* Left: Mini-Map Overlay */}
                <div className="pointer-events-auto flex flex-col gap-4">
                    <AnimatePresence>
                        {showMiniMap && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                className="w-56 h-56 glass-morphism border-white/5 relative overflow-hidden group shadow-2xl"
                            >
                                <div className="absolute inset-0 bg-[#050505]">
                                    {/* Abstract Map Grid */}
                                    <div className="absolute inset-0 bg-[linear-gradient(rgba(34,211,238,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.05)_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
                                    <div className="absolute top-1/2 left-1/2 w-40 h-40 -translate-x-1/2 -translate-y-1/2 border border-cyan-500/5 rounded-full"></div>
                                    <div className="absolute top-1/2 left-1/2 w-20 h-20 -translate-x-1/2 -translate-y-1/2 border border-cyan-500/10 rounded-full"></div>
                                    
                                    {/* Player Blip */}
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                                        <motion.div 
                                            animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                                            transition={{ repeat: Infinity, duration: 1.5 }}
                                            className="w-3 h-3 bg-white shadow-[0_0_15px_white] rounded-full"
                                        />
                                        <Compass size={16} className="text-cyan-500 mt-2 animate-pulse" />
                                    </div>
 
                                    {/* POI Blips */}
                                    {pointsOfInterest.map((poi, i) => (
                                        <motion.div 
                                            key={poi.id}
                                            animate={{ opacity: [0.3, 1, 0.3] }}
                                            transition={{ repeat: Infinity, duration: 2, delay: i * 0.5 }}
                                            style={{ top: `${poi.y}%`, left: `${poi.x}%` }}
                                            className={`absolute w-2 h-2 rounded-full border border-white/20 shadow-[0_0_8px] ${
                                                poi.type === 'unity' ? 'bg-amber-500 shadow-amber-500/50' : 
                                                poi.type === 'lidar' ? 'bg-cyan-400 shadow-cyan-400/50' : 'bg-white shadow-white/50'
                                            }`}
                                        >
                                            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                                                <span className="text-[6px] font-mono font-bold text-white uppercase bg-black/80 px-1 border border-white/5">{poi.title}</span>
                                            </div>
                                        </motion.div>
                                    ))}
                                    {pointsOfInterest.length === 0 && (
                                        <div className="absolute inset-0 flex items-center justify-center opacity-20">
                                            <span className="text-[7px] font-mono text-slate-500 uppercase tracking-widest italic">No_Local_Nodes</span>
                                        </div>
                                    )}
                                </div>
                                <div className="absolute top-1/2 left-1/2 h-full w-[1px] bg-cyan-500/10 -rotate-45"></div>
                                <div className="absolute top-1/2 left-1/2 h-full w-[1px] bg-cyan-500/10 rotate-45"></div>

                                <div className="absolute top-3 left-3 flex items-center gap-2 px-2 py-1 bg-black/60 border border-white/5 backdrop-blur-sm">
                                    <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-pulse shadow-[0_0_5px_cyan]"></div>
                                    <span className="text-[8px] font-mono text-cyan-400 uppercase tracking-widest font-black">TACTICAL_HUD_V2</span>
                                </div>
                                
                                <div className="absolute bottom-3 right-3 text-[7px] font-mono text-slate-500 text-right">
                                    GRID: ALPHA-09<br/>
                                    SCAN: 24.1s
                                </div>

                                {/* Scanning Line */}
                                <motion.div 
                                    animate={{ top: ['0%', '100%'] }}
                                    transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                                    className="absolute left-0 w-full h-[1px] bg-cyan-500/40 shadow-[0_0_10px_cyan]"
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="flex items-center gap-5">
                        <button 
                            onClick={() => setShowMiniMap(!showMiniMap)}
                            className={`w-12 h-12 flex items-center justify-center border transition-all relative overflow-hidden group/mapbtn ${showMiniMap ? 'bg-cyan-500 border-cyan-400 text-black shadow-[0_0_20px_rgba(34,211,238,0.4)]' : 'glass-morphism border-white/10 text-slate-500 hover:text-white hover:border-cyan-500/50'}`}
                        >
                            {!showMiniMap && <div className="absolute inset-0 bg-white/5 translate-y-full group-hover/mapbtn:translate-y-0 transition-transform"></div>}
                            <MapIcon size={20} className="relative z-10" />
                        </button>
                        <div className="flex flex-col">
                            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest leading-none font-bold">Spatial_Feed</span>
                            <span className="text-[11px] font-mono text-white uppercase tracking-[0.2em] mt-2 font-black">{showMiniMap ? 'Active_Scan' : 'Feed_Paused'}</span>
                        </div>
                    </div>
                </div>

                {/* Right: Interaction/Movement Menu */}
                <div className="flex gap-6 pointer-events-auto items-end">
                    <div className="flex flex-col gap-3">
                        <div className="flex gap-3">
                            <ControlGroup 
                                active={activeMode === 'move'} 
                                onClick={() => handleModeChange('move')}
                                icon={Move}
                                label="Movement"
                                subLabel={movementType === 'teleport' ? "Teleport" : "Smooth"}
                            />
                            {activeMode === 'move' && (
                                <motion.div 
                                    initial={{ x: 20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    className="flex flex-col gap-2 p-1 glass-morphism border-white/5"
                                >
                                    <button 
                                        onClick={() => setMovementType('teleport')}
                                        className={`px-3 py-1.5 text-[8px] font-mono uppercase tracking-widest border transition-all ${movementType === 'teleport' ? 'bg-cyan-500/20 border-cyan-400 text-cyan-400' : 'text-slate-500 hover:text-white border-transparent'}`}
                                    >
                                        Teleport
                                    </button>
                                    <button 
                                        onClick={() => setMovementType('smooth')}
                                        className={`px-3 py-1.5 text-[8px] font-mono uppercase tracking-widest border transition-all ${movementType === 'smooth' ? 'bg-cyan-500/20 border-cyan-400 text-cyan-400' : 'text-slate-500 hover:text-white border-transparent'}`}
                                    >
                                        Smooth
                                    </button>
                                </motion.div>
                            )}
                        </div>
                        
                        <div className="flex gap-3">
                            <ControlGroup 
                                active={activeMode === 'flight'} 
                                onClick={() => handleModeChange('flight')}
                                icon={Wind}
                                label="Flight"
                                subLabel="Gliding"
                            />
                             {activeMode === 'flight' && (
                                <motion.div 
                                    initial={{ x: 20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    className="flex flex-col gap-2 p-1 glass-morphism border-white/5"
                                >
                                    <button 
                                        onClick={() => setAltitude(prev => Math.min(prev + 100, 5000))}
                                        className="px-3 py-1.5 text-[8px] font-mono uppercase tracking-widest text-slate-500 hover:text-cyan-400 border border-transparent hover:border-cyan-500/20"
                                    >
                                        Ascend
                                    </button>
                                    <button 
                                        onClick={() => setAltitude(prev => Math.max(prev - 100, 0))}
                                        className="px-3 py-1.5 text-[8px] font-mono uppercase tracking-widest text-slate-500 hover:text-cyan-400 border border-transparent hover:border-cyan-500/20"
                                    >
                                        Descend
                                    </button>
                                </motion.div>
                            )}
                        </div>

                        <div className="flex gap-3">
                            <ControlGroup 
                                active={activeMode === 'interact'} 
                                onClick={() => handleModeChange('interact')}
                                icon={Hand}
                                label="Interact"
                                subLabel={interactionType === 'point' ? "Point" : "Grab"}
                            />
                            {activeMode === 'interact' && (
                                <motion.div 
                                    initial={{ x: 20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    className="flex flex-col gap-2 p-1 glass-morphism border-white/5"
                                >
                                    <button 
                                        onClick={() => setInteractionType('point')}
                                        className={`px-3 py-1.5 text-[8px] font-mono uppercase tracking-widest border transition-all ${interactionType === 'point' ? 'bg-amber-500/20 border-amber-400 text-amber-400' : 'text-slate-500 hover:text-white border-transparent'}`}
                                    >
                                        Point
                                    </button>
                                    <button 
                                        onClick={() => setInteractionType('grab')}
                                        className={`px-3 py-1.5 text-[8px] font-mono uppercase tracking-widest border transition-all ${interactionType === 'grab' ? 'bg-amber-500/20 border-amber-400 text-amber-400' : 'text-slate-500 hover:text-white border-transparent'}`}
                                    >
                                        Grab
                                    </button>
                                </motion.div>
                            )}
                        </div>
                    </div>

                    {/* Active Mode Details */}
                    <div className="w-72 glass-morphism border-white/5 p-8 flex flex-col justify-between relative overflow-hidden group">
                        <div className="absolute inset-0 bg-white/[0.01] pointer-events-none"></div>
                        <div className="absolute top-0 right-0 p-2 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                             {activeMode === 'move' && <Move size={80} />}
                             {activeMode === 'flight' && <Wind size={80} />}
                             {activeMode === 'interact' && <Hand size={80} />}
                        </div>
                        
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-6">
                                <motion.div 
                                    layoutId="mode-indicator"
                                    className={`w-1.5 h-4 ${activeMode === 'interact' ? 'bg-amber-500' : 'bg-cyan-500'}`} 
                                />
                                <span className="text-[12px] font-mono font-black text-white uppercase tracking-[0.3em]">{activeMode} Node</span>
                            </div>
                            <p className="text-[11px] text-slate-400 font-medium leading-relaxed italic mb-8 border-l border-white/10 pl-4 py-1">
                                {activeMode === 'move' && `Relocation sequencing active. Using ${movementType} protocols for spatial traversal.`}
                                {activeMode === 'flight' && `Aerodynamic stabilizers engaged. Current altitude locked at ${altitude}m.`}
                                {activeMode === 'interact' && `Tactile interaction grid active. Multi-spectral ${interactionType} sensors online.`}
                            </p>
                        </div>
                        
                        <div className="flex justify-between items-end border-t border-white/5 pt-6 relative z-10">
                            <div className="flex flex-col">
                                <span className="text-[9px] font-mono text-slate-600 uppercase tracking-widest font-bold">Kernel_ID</span>
                                <span className="text-[11px] font-mono text-white font-black tracking-widest opacity-80">SYS_HUD_4.8</span>
                            </div>
                            <div className={`w-10 h-10 rounded-full border flex items-center justify-center animate-spin-slow ${activeMode === 'interact' ? 'border-amber-500/20' : 'border-cyan-500/20'}`}>
                                <Target size={14} className={activeMode === 'interact' ? 'text-amber-500/40' : 'text-cyan-500/40'} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ControlGroup({ active, onClick, icon: Icon, label, subLabel }: any) {
    return (
        <button 
            onClick={onClick}
            className={`flex items-center gap-5 px-8 py-4 border transition-all group overflow-hidden relative min-w-[200px] ${active ? (label === 'Interact' ? 'bg-amber-600 border-amber-500 text-black shadow-[0_0_30px_rgba(245,158,11,0.3)]' : 'bg-cyan-500 border-cyan-400 text-black shadow-[0_0_30px_rgba(34,211,238,0.4)]') : 'glass-morphism border-white/5 text-slate-400 hover:text-white hover:border-white/20'}`}
        >
            {active && (
                <motion.div 
                    layoutId="active-pill"
                    className="absolute left-0 top-0 bottom-0 w-1.5 bg-white shadow-[0_0_15px_white]" 
                />
            )}
            <div className="relative">
                <Icon size={20} className={active ? 'text-black' : 'text-slate-500 group-hover:text-white transition-colors'} />
                {!active && (
                    <div className="absolute inset-0 bg-cyan-400 blur-lg opacity-0 group-hover:opacity-20 transition-opacity"></div>
                )}
            </div>
            <div className={`flex flex-col items-start transition-all ${active ? 'opacity-100 translate-x-0' : 'opacity-60 -translate-x-2'}`}>
                <span className="text-[11px] font-black uppercase tracking-[0.2em]">{label}</span>
                <span className={`text-[8px] font-mono uppercase tracking-[0.2em] ${active ? 'opacity-70' : 'opacity-40 group-hover:opacity-100'}`}>{subLabel}</span>
            </div>
            
            {!active && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-10 transition-opacity">
                    <MousePointer2 size={12} />
                </div>
            )}
        </button>
    );
}

