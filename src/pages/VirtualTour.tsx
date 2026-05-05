import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
    Maximize2, 
    Smartphone, 
    ArrowLeft, 
    ChevronUp, 
    ChevronDown, 
    ChevronLeft, 
    ChevronRight, 
    Eye, 
    Settings,
    Activity,
    Compass,
    Target,
    Layers,
    Navigation2,
    ZoomIn,
    ZoomOut,
    Box,
    Globe,
    Map as MapIcon,
    Loader2
} from "lucide-react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, useMap, Marker, Tooltip } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icons
// @ts-ignore
import icon from 'leaflet/dist/images/marker-icon.png';
// @ts-ignore
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;
import { doc, onSnapshot } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { logUserActivity, UserAction } from "../lib/activityTracker";
import UnitySimulation from "../components/UnitySimulation";

function MapController({ zoom, panDelta, onPanComplete }: { zoom: number, panDelta: { x: number, y: number } | null, onPanComplete: () => void }) {
    const map = useMap();
    
    useEffect(() => {
        map.setZoom(zoom);
    }, [zoom, map]);

    useEffect(() => {
        if (panDelta) {
            const center = map.getCenter();
            const zoomLevel = map.getZoom();
            // Adjust pan sensitivity based on zoom
            const factor = 40 / Math.pow(2, zoomLevel);
            map.panTo([
                center.lat + panDelta.y * factor,
                center.lng + panDelta.x * factor
            ], { animate: true });
            onPanComplete();
        }
    }, [panDelta, map, onPanComplete]);

    return null;
}

export default function VirtualTour() {
    const [isVRMode, setIsVRMode] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [locationData] = useState({
        name: "Thaba-Bosiu",
        coords: "29.3499° S, 27.6714° E",
        elevation: "1,804m",
        status: "System_Secure",
        nodes: ["Moshoeshoe_Citadel", "Qiloane_Peak", "Missionary_Link"]
    });
    
    const [zoom, setZoom] = useState(16);
    const [panDelta, setPanDelta] = useState<{ x: number, y: number } | null>(null);
    const [viewMode, setViewMode] = useState<'MAP' | '3D'>('3D');
    const [systemConfig, setSystemConfig] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [hoveredPoi, setHoveredPoi] = useState<string | null>(null);

    const pointsOfInterest = [
        { id: 'palace', name: "Moshoeshoe's Citadel", coords: [-29.3516, 27.6711], desc: "The strategic royal residence and command center of the Basotho Kingdom." },
        { id: 'qiloane', name: "Qiloane Peak", coords: [-29.3550, 27.6690], desc: "The distinctive conical peak that inspired the traditional Basotho hat (Mokorotlo)." },
        { id: 'graves', name: "Royal Cemetery", coords: [-29.3522, 27.6720], desc: "Sacred burial grounds where King Moshoeshoe I and his descendants rest." },
        { id: 'pass', name: "Khubelu Pass", coords: [-29.3540, 27.6630], desc: "The primary historical ascent path used to defend the plateau against invaders." }
    ];

    // Ascent Tour State
    const [ascentActive, setAscentActive] = useState(false);
    const [ascentStep, setAscentStep] = useState(0);
    const [ascentTelemetry, setAscentTelemetry] = useState({
        altitude: 1420,
        temp: 18,
        heartRate: 72
    });

    const ascentStages = [
        { name: "Foothills_Base_Camp", alt: 1420, label: "Initializing Ascent Procedure...", coords: [-29.3556, 27.6625], description: "The starting point of many historical expeditions. Here, the sandstone base of the plateau meets the surrounding plains." },
        { name: "Steep_Slope_Navigation", alt: 1640, label: "Navigating Vertical Ridge Logic...", coords: [-29.3535, 27.6680], description: "A treacherous section of the climb where the natural defenses of the mountain become evident." },
        { name: "Fortress_Plateau_Entry", alt: 1780, label: "Approaching Ancient Gates...", coords: [-29.3520, 27.6705], description: "The critical bottleneck that allowed King Moshoeshoe's warriors to withstand massive sieges." },
        { name: "Royal_Citadel_Peak", alt: 1804, label: "Objective Reached: Summit Protocol Secure", coords: [-29.3516, 27.6711], description: "Standing at the summit. From here, the king could see all approaching threats across the Free State." }
    ];

    useEffect(() => {
        let timer: any;
        if (ascentActive && ascentStep < ascentStages.length - 1) {
            timer = setTimeout(() => {
                setAscentStep(prev => prev + 1);
            }, 6000); // 6 seconds per stage
        } else if (ascentActive && ascentStep === ascentStages.length - 1) {
            // Completed
            logUserActivity(UserAction.ASCENT_COMPLETE, "Thaba-Bosiu_Alpha", { peak: ascentStages[ascentStep].name });
            setTimeout(() => setAscentActive(false), 10000);
        }
        return () => clearTimeout(timer);
    }, [ascentActive, ascentStep]);

    // Update Telemetry during ascent
    useEffect(() => {
        if (ascentActive) {
            const targetAlt = ascentStages[ascentStep].alt;
            const currentAlt = ascentTelemetry.altitude;
            if (currentAlt < targetAlt) {
                const stepAlt = Math.ceil((targetAlt - currentAlt) / 10);
                const timer = setInterval(() => {
                    setAscentTelemetry(prev => ({
                        ...prev,
                        altitude: prev.altitude + stepAlt > targetAlt ? targetAlt : prev.altitude + stepAlt,
                        heartRate: 85 + Math.floor(Math.random() * 20)
                    }));
                }, 100);
                return () => clearInterval(timer);
            }
        }
    }, [ascentActive, ascentStep]);

    useEffect(() => {
        logUserActivity(UserAction.SECTOR_ENTER, "Thaba-Bosiu_Alpha");

        const configUnsub = onSnapshot(doc(db, "config", "system"), (snapshot) => {
            if (snapshot.exists()) {
                setSystemConfig(snapshot.data());
            }
            setLoading(false);
        }, (error) => {
            handleFirestoreError(error, OperationType.GET, "config/system");
            setLoading(false);
        });
        return () => configUnsub();
    }, []);

    const handlePan = (direction: 'up' | 'down' | 'left' | 'right') => {
        switch(direction) {
            case 'up': setPanDelta({ x: 0, y: 0.001 }); break;
            case 'down': setPanDelta({ x: 0, y: -0.001 }); break;
            case 'left': setPanDelta({ x: -0.001, y: 0 }); break;
            case 'right': setPanDelta({ x: 0.001, y: 0 }); break;
        }
    };

    const toggleVR = () => setIsVRMode(!isVRMode);
    
    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
            setIsFullscreen(true);
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
                setIsFullscreen(false);
            }
        }
    };

    // Google Maps 3D/Satellite View centered on Thaba Bosiu
    const mapUrl = "https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d3578.1!2d27.671373!3d-29.349949!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e1!3m2!1sen!2sls!4v1714823200000!5m2!1sen!2sls";

    return (
        <div className="fixed inset-0 z-[200] bg-black overflow-hidden h-screen w-screen flex flex-col">
            {/* Top HUD */}
            <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start z-50 pointer-events-none">
                <motion.div 
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="flex flex-col gap-2 pointer-events-auto"
                >
                    <Link to="/" className="w-10 h-10 border border-white/20 bg-black/40 backdrop-blur-md flex items-center justify-center hover:bg-cyan-500 hover:text-black transition-all corner-accents">
                        <ArrowLeft size={20} />
                    </Link>
                    <div className="hud-glass p-4 border-l-2 border-cyan-500 bg-black/40">
                        <h2 className="text-xl font-display font-black text-white uppercase tracking-tighter">Thaba-Bosiu_Alpha</h2>
                        <div className="flex items-center gap-4 mt-1 opacity-60">
                            <span className="text-[8px] font-mono tracking-widest text-cyan-400">Primary_Fortress_Nexus</span>
                            <span className="text-[8px] font-mono tracking-widest">{ascentActive ? `${ascentTelemetry.altitude}m` : locationData.elevation}</span>
                        </div>
                    </div>

                    {!ascentActive && (
                        <button 
                            onClick={() => {
                                setAscentActive(true);
                                setAscentStep(0);
                                setViewMode('3D');
                            }}
                            className="mt-4 px-6 py-3 bg-cyan-500 text-black font-display font-black uppercase text-[10px] tracking-[0.2em] corner-accents shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:scale-105 transition-all flex items-center gap-3 w-fit pointer-events-auto"
                        >
                            <Navigation2 size={16} fill="currentColor" />
                            Start_Mountain_Ascent
                        </button>
                    )}
                </motion.div>

                <motion.div 
                    initial={{ x: 20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="flex items-center gap-3 pointer-events-auto"
                >
                    <div className="flex bg-black/60 border border-white/10 p-1 corner-accents mr-4">
                        <button 
                            onClick={() => setViewMode('MAP')}
                            className={`px-3 py-1.5 flex items-center gap-2 transition-all ${viewMode === 'MAP' ? 'bg-cyan-500 text-black font-bold' : 'text-white/40 hover:text-white'}`}
                        >
                            <Globe size={14} />
                            <span className="text-[9px] uppercase tracking-widest">Satellite_Aerial</span>
                        </button>
                        <button 
                            onClick={() => setViewMode('3D')}
                            className={`px-3 py-1.5 flex items-center gap-2 transition-all ${viewMode === '3D' ? 'bg-cyan-500 text-black font-bold' : 'text-white/40 hover:text-white'}`}
                        >
                            <Box size={14} />
                            <span className="text-[9px] uppercase tracking-widest">Enable_3D_Sim</span>
                        </button>
                    </div>

                    <button 
                        onClick={toggleVR}
                        className={`px-4 py-2 border transition-all flex items-center gap-2 corner-accents ${isVRMode ? 'bg-amber-500 border-amber-400 text-black' : 'bg-black/40 border-white/20 text-white hover:border-cyan-500'}`}
                    >
                        <Smartphone size={16} />
                        <span className="text-[9px] font-black uppercase tracking-widest">{isVRMode ? 'Exit VR' : 'Enable VR Goggles'}</span>
                    </button>
                    <button 
                        onClick={toggleFullscreen}
                        className="w-10 h-10 bg-black/40 border border-white/20 flex items-center justify-center hover:border-cyan-500 text-white transition-all corner-accents"
                    >
                        <Maximize2 size={18} />
                    </button>
                </motion.div>
            </div>

            {/* Main Content Area */}
            <div className={`flex-1 relative flex overflow-hidden transition-all duration-700 ${isVRMode ? 'bg-slate-900 gap-1' : ''}`}>
                <AnimatePresence mode="wait">
                    {/* View Engine */}
                    <div className="flex-1 flex overflow-hidden w-full h-full">
                        {/* Left Eye / Main View */}
                        <div className={`relative flex-1 h-full overflow-hidden transition-all duration-700 ${isVRMode ? 'border-r border-black/20' : ''}`}>
                            {viewMode === 'MAP' ? (
                                <MapContainer 
                                    center={ascentActive ? [ascentStages[ascentStep].coords[0], ascentStages[ascentStep].coords[1]] : [-29.3516, 27.6711]} 
                                    zoom={ascentActive ? 18 : zoom} 
                                    zoomControl={false}
                                    dragging={true}
                                    className="w-full h-full"
                                    style={{ background: '#050505' }}
                                >
                                    <TileLayer
                                        attribution='Tiles &copy; Esri'
                                        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                                    />
                                    <MapController zoom={zoom} panDelta={panDelta} onPanComplete={() => setPanDelta(null)} />
                                    {pointsOfInterest.map(poi => (
                                        <Marker key={poi.id} position={[poi.coords[0], poi.coords[1]]}>
                                            <Tooltip>
                                                <div className="font-mono p-2 max-w-[200px]">
                                                    <p className="text-cyan-600 font-bold uppercase text-[10px] mb-1">{poi.name}</p>
                                                    <p className="text-[9px] text-slate-700 leading-tight">{poi.desc}</p>
                                                </div>
                                            </Tooltip>
                                        </Marker>
                                    ))}
                                </MapContainer>
                            ) : (
                                <div className="w-full h-full bg-black">
                                    {systemConfig?.heroUnityConfig?.loaderUrl ? (
                                        <UnitySimulation config={systemConfig.heroUnityConfig} />
                                    ) : (
                                        <div className="flex flex-col items-center justify-center h-full text-slate-500 font-mono gap-4">
                                            <Loader2 size={32} className="animate-spin opacity-20" />
                                            <p className="text-[10px] tracking-[0.4em] uppercase">Awaiting_3D_Protocols...</p>
                                        </div>
                                    )}
                                </div>
                            )}
                            {/* Overlay Vignette for VR immersion */}
                            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,_transparent_40%,_rgba(0,0,0,0.6)_100%)] z-10"></div>
                        </div>

                        {/* Right Eye (Only in VR Mode) */}
                        {isVRMode && (
                            <motion.div 
                                initial={{ opacity: 0, width: 0 }}
                                animate={{ opacity: 1, width: '100%' }}
                                exit={{ opacity: 0, width: 0 }}
                                className="relative flex-1 h-full overflow-hidden"
                            >
                                {viewMode === 'MAP' ? (
                                    <MapContainer 
                                        center={ascentActive ? [ascentStages[ascentStep].coords[0], ascentStages[ascentStep].coords[1]] : [-29.3516, 27.6711]} 
                                        zoom={ascentActive ? 18 : zoom} 
                                        zoomControl={false}
                                        dragging={true}
                                        className="w-full h-full"
                                        style={{ background: '#050505' }}
                                    >
                                        <TileLayer
                                            attribution='Tiles &copy; Esri'
                                            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                                        />
                                    <MapController zoom={zoom} panDelta={panDelta} onPanComplete={() => setPanDelta(null)} />
                                    {pointsOfInterest.map(poi => (
                                        <Marker key={poi.id} position={[poi.coords[0], poi.coords[1]]}>
                                            <Tooltip>
                                                <div className="font-mono p-2 max-w-[200px]">
                                                    <p className="text-cyan-600 font-bold uppercase text-[10px] mb-1">{poi.name}</p>
                                                    <p className="text-[9px] text-slate-700 leading-tight">{poi.desc}</p>
                                                </div>
                                            </Tooltip>
                                        </Marker>
                                    ))}
                                </MapContainer>
                                ) : (
                                    <div className="w-full h-full bg-black">
                                        {systemConfig?.heroUnityConfig?.loaderUrl ? (
                                            <UnitySimulation config={systemConfig.heroUnityConfig} />
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full text-slate-500 font-mono gap-4">
                                                <Loader2 size={32} className="animate-spin opacity-20" />
                                                <p className="text-[10px] tracking-[0.4em] uppercase">Awaiting_3D_Protocols...</p>
                                            </div>
                                        )}
                                        
                                        {/* Spatial Hotspots for 3D View */}
                                        <div className="absolute inset-0 pointer-events-none z-20">
                                            {/* Hotspots for Left Eye */}
                                            {viewMode === '3D' && !ascentActive && pointsOfInterest.map((poi, idx) => (
                                                <div 
                                                    key={`3d-poi-left-${poi.id}`}
                                                    className="absolute"
                                                    style={{ 
                                                        left: `${30 + (idx * 15)}%`, 
                                                        top: `${40 + (idx * 5)}%`,
                                                        pointerEvents: 'auto'
                                                    }}
                                                >
                                                    <div className="group relative">
                                                        <div className="w-4 h-4 border border-cyan-500 rounded-full flex items-center justify-center bg-cyan-500/10 hover:bg-cyan-500 hover:scale-125 transition-all cursor-crosshair">
                                                            <div className="w-1 h-1 bg-cyan-500 rounded-full animate-ping"></div>
                                                        </div>
                                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-48 opacity-0 group-hover:opacity-100 transition-all pointer-events-none scale-95 group-hover:scale-100">
                                                            <div className="hud-glass bg-black/80 p-3 border-cyan-500/40 text-left">
                                                                <p className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest mb-1">{poi.name}</p>
                                                                <p className="text-[9px] text-white/70 leading-relaxed font-light">{poi.desc}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Spatial Hotspots for Right Eye */}
                                        <div className="absolute inset-0 pointer-events-none z-20">
                                            {viewMode === '3D' && !ascentActive && pointsOfInterest.map((poi, idx) => (
                                                <div 
                                                    key={`3d-poi-right-${poi.id}`}
                                                    className="absolute"
                                                    style={{ 
                                                        left: `${30 + (idx * 15)}%`, 
                                                        top: `${40 + (idx * 5)}%`,
                                                        pointerEvents: 'auto'
                                                    }}
                                                >
                                                    <div className="group relative">
                                                        <div className="w-4 h-4 border border-cyan-500 rounded-full flex items-center justify-center bg-cyan-500/10 hover:bg-cyan-500 hover:scale-125 transition-all cursor-crosshair">
                                                            <div className="w-1 h-1 bg-cyan-500 rounded-full animate-ping"></div>
                                                        </div>
                                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-48 opacity-0 group-hover:opacity-100 transition-all pointer-events-none scale-95 group-hover:scale-100">
                                                            <div className="hud-glass bg-black/80 p-3 border-cyan-500/40 text-left">
                                                                <p className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest mb-1">{poi.name}</p>
                                                                <p className="text-[9px] text-white/70 leading-relaxed font-light">{poi.desc}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Ascent HUD Overlay for 3D View */}
                                        <AnimatePresence>
                                            {ascentActive && (
                                                <motion.div 
                                                    initial={{ opacity: 0, y: 50 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: 50 }}
                                                    className="absolute bottom-32 left-1/2 -translate-x-1/2 w-full max-w-xl z-50 px-10 pointer-events-none"
                                                >
                                                    <div className="hud-glass bg-black/60 p-6 border-cyan-500/30">
                                                        <div className="flex justify-between items-end mb-4">
                                                            <div>
                                                                <p className="text-[10px] font-mono text-cyan-400 uppercase tracking-[0.4em] mb-1">Sector_Active</p>
                                                                <h3 className="text-xl font-display font-black text-white uppercase tracking-tighter">{ascentStages[ascentStep].name}</h3>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-[10px] font-mono text-white opacity-40 uppercase mb-1">Altitude</p>
                                                                <p className="text-2xl font-display font-black text-white">{ascentTelemetry.altitude}M</p>
                                                            </div>
                                                        </div>
                                                        
                                                        <div className="h-1 bg-white/5 w-full relative mb-4">
                                                            <motion.div 
                                                                className="absolute h-full bg-cyan-500 shadow-[0_0_10px_cyan]"
                                                                initial={{ width: '0%' }}
                                                                animate={{ width: `${((ascentStep + 1) / ascentStages.length) * 100}%` }}
                                                                transition={{ duration: 1 }}
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-3 text-cyan-400/80 font-mono text-[9px] uppercase tracking-widest mb-2">
                                                            <span className="w-2 h-2 bg-cyan-500 animate-ping rounded-full"></span>
                                                            {ascentStages[ascentStep].label}
                                                        </div>
                                                        <p className="text-[10px] text-white/50 italic leading-relaxed">
                                                            {ascentStages[ascentStep].description}
                                                        </p>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                )}
                                <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,_transparent_40%,_rgba(0,0,0,0.6)_100%)] z-10"></div>
                            </motion.div>
                        )}
                    </div>
                </AnimatePresence>

                {/* VR Divider Line */}
                {isVRMode && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-full bg-black z-40"></div>
                )}

                {/* Navigational Arrows Overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                    <div className={`grid grid-cols-3 gap-16 transition-all duration-500 ${isVRMode ? 'scale-75 opacity-40' : 'scale-100 opacity-60'}`}>
                        <div />
                        <button 
                            onClick={() => handlePan('up')}
                            className="p-4 bg-black/40 border border-white/20 text-white hover:bg-cyan-500 hover:text-black pointer-events-auto group transition-all corner-accents"
                        >
                            <ChevronUp className="group-hover:-translate-y-1 transition-transform" />
                        </button>
                        <div />
                        
                        <button 
                            onClick={() => handlePan('left')}
                            className="p-4 bg-black/40 border border-white/20 text-white hover:bg-cyan-500 hover:text-black pointer-events-auto group transition-all corner-accents"
                        >
                            <ChevronLeft className="group-hover:-translate-x-1 transition-transform" />
                        </button>
                        <div className="flex items-center justify-center p-4">
                            <div className="w-16 h-16 border-2 border-cyan-500/30 rounded-full flex items-center justify-center">
                                <Target className="text-cyan-500 animate-pulse" />
                            </div>
                        </div>
                        <button 
                            onClick={() => handlePan('right')}
                            className="p-4 bg-black/40 border border-white/20 text-white hover:bg-cyan-500 hover:text-black pointer-events-auto group transition-all corner-accents"
                        >
                            <ChevronRight className="group-hover:translate-x-1 transition-transform" />
                        </button>
                        
                        <div />
                        <button 
                            onClick={() => handlePan('down')}
                            className="p-4 bg-black/40 border border-white/20 text-white hover:bg-cyan-500 hover:text-black pointer-events-auto group transition-all corner-accents"
                        >
                            <ChevronDown className="group-hover:translate-y-1 transition-transform" />
                        </button>
                        <div />
                    </div>
                </div>
            </div>

            {/* Bottom HUD - Diagnostics */}
            <div className="absolute bottom-6 left-0 w-full px-10 flex justify-between items-end pointer-events-none">
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-4 text-cyan-400 font-mono text-[8px] uppercase tracking-[0.4em]">
                        <Activity size={12} className="animate-pulse" /> Live_Sync: ACTIVE
                    </div>
                    <div className="w-48 h-[1px] bg-cyan-500/20 relative">
                        <motion.div 
                            animate={{ left: ['0%', '100%'] }}
                            transition={{ duration: 3, repeat: Infinity }}
                            className="absolute top-0 w-8 h-full bg-cyan-500"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-10">
                    <div className="text-right">
                        <p className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Signal_Source</p>
                        <p className="text-[9px] font-mono text-white font-black uppercase">Sentinel_Sat_04</p>
                    </div>
                    
                    <div className="w-px h-10 bg-white/10"></div>
                    
                    <div className="flex flex-col gap-2 pointer-events-auto">
                        <p className="text-[7px] font-mono text-cyan-500 uppercase tracking-widest leading-none">Optical_Zoom</p>
                        <div className="flex items-center gap-2">
                             <button 
                                onClick={() => setZoom(prev => Math.max(prev - 1, 3))}
                                className="w-6 h-6 border border-white/10 flex items-center justify-center hover:bg-cyan-500/20 transition-all"
                             >
                                <ZoomOut size={12} />
                             </button>
                             <input 
                                type="range" 
                                min="3" 
                                max="18" 
                                value={zoom}
                                onChange={(e) => setZoom(parseInt(e.target.value))}
                                className="w-24 h-1 bg-white/10 appearance-none cursor-pointer accent-cyan-500"
                            />
                            <button 
                                onClick={() => setZoom(prev => Math.min(prev + 1, 18))}
                                className="w-6 h-6 border border-white/10 flex items-center justify-center hover:bg-cyan-500/20 transition-all"
                             >
                                <ZoomIn size={12} />
                             </button>
                        </div>
                    </div>

                    <div className="w-12 h-12 rounded-none border border-white/10 flex items-center justify-center bg-black/40">
                       <Compass className="text-amber-500 animate-[spin_10s_linear_infinite]" size={20} />
                    </div>
                </div>
            </div>

            {/* Scanline Effect Overlay */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden mix-blend-overlay opacity-30 z-[100]">
                <div className="absolute inset-0 scanline"></div>
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>
            </div>

            {/* Lens Refraction (Only in VR) */}
            {isVRMode && (
                <div className="absolute inset-0 pointer-events-none z-[150] shadow-[inset_0_0_200px_rgba(0,0,0,0.9)]"></div>
            )}
        </div>
    );
}
