import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Play } from 'lucide-react';

// Fix for leaflet default icon issue in React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const tacticalIcon = L.divIcon({
  className: 'custom-tactical-icon',
  html: `
    <div class="relative w-6 h-6 flex items-center justify-center">
      <div class="absolute inset-0 bg-cyan-500/20 rounded-full animate-ping"></div>
      <div class="w-3 h-3 bg-cyan-500 border border-white/50 shadow-[0_0_10px_rgba(34,211,238,0.8)] rotate-45"></div>
      <div class="absolute -bottom-1 w-1 h-4 bg-gradient-to-t from-cyan-500/0 to-cyan-500/80"></div>
    </div>
  `,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface Location {
  id: string;
  title: string;
  lat: number;
  lng: number;
  thumbnailUrl: string;
  description?: string;
  type?: string;
}

interface InteractiveMapProps {
  locations: Location[];
}

function SetViewOnClick({ animateRef }: { animateRef: boolean }) {
  const map = useMap();
  useEffect(() => {
    // Spatial centering logic
  }, [map]);
  return null;
}

function TourController({ isActive, currentTarget }: { isActive: boolean, currentTarget?: Location }) {
    const map = useMap();
    useEffect(() => {
        if (isActive && currentTarget) {
            map.flyTo([currentTarget.lat, currentTarget.lng], 14, {
                duration: 2.5
            });
        }
    }, [isActive, currentTarget, map]);
    return null;
}

export default function InteractiveMap({ locations }: InteractiveMapProps) {
  const navigate = useNavigate();
  const [hoveredLocation, setHoveredLocation] = useState<Location | null>(null);

  const [viewMode, setViewMode] = useState<'grid' | 'satellite'>('satellite');
  const [isTouring, setIsTouring] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);

  useEffect(() => {
    let interval: any;
    if (isTouring && locations.length > 0) {
      interval = setInterval(() => {
        setTourIndex((prev) => (prev + 1) % locations.length);
      }, 5000); // Change location every 5 seconds
    }
    return () => clearInterval(interval);
  }, [isTouring, locations.length]);

  return (
    <div 
      className="w-full h-[600px] rounded-none border border-white/10 overflow-hidden relative hud-glass mb-16 corner-accents group/map"
      onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
          e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
      }}
    >
      {/* HUD Header */}
      <div className="absolute top-0 left-0 w-full z-[500] p-6 pointer-events-none flex justify-between items-start">
        <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-cyan-500 animate-pulse"></div>
                <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-[0.4em]">Tactical_Map_Overlay // Earth_Spatial_Grid</span>
            </div>
            <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest pl-5 flex items-center gap-4">
                <span>SCANNING_NODES: {locations.length} // EARTH_LINK_ACTIVE</span>
                <span className="w-1 h-1 bg-slate-800 rounded-full"></span>
                <span className="text-cyan-500/40 animate-pulse">HOVER_TO_PREVIEW // CLICK_TO_INITIALIZE</span>
            </div>
        </div>
        <div className="flex gap-4 pointer-events-auto">
            <button 
                onClick={() => setViewMode('grid')}
                className={`hud-glass px-4 py-2 border-white/5 text-[9px] font-mono uppercase tracking-widest transition-all ${viewMode === 'grid' ? 'bg-cyan-500 text-black border-cyan-400' : 'bg-black/40 text-cyan-500/60 hover:text-cyan-400'}`}
            >
                Grid_XRay
            </button>
            <button 
                onClick={() => setViewMode('satellite')}
                className={`hud-glass px-4 py-2 border-white/5 text-[9px] font-mono uppercase tracking-widest transition-all ${viewMode === 'satellite' ? 'bg-cyan-500 text-black border-cyan-400' : 'bg-black/40 text-cyan-500/60 hover:text-cyan-400'}`}
            >
                Satellite_Earth
            </button>
            <button 
                onClick={() => setIsTouring(!isTouring)}
                className={`hud-glass px-4 py-2 border-white/5 text-[9px] font-mono uppercase tracking-widest transition-all flex items-center gap-2 ${isTouring ? 'bg-amber-500 text-black border-amber-400' : 'bg-black/40 text-amber-500/60 hover:text-amber-400'}`}
            >
                {isTouring ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                {isTouring ? "Touring_Active" : "Initiate_Tour"}
            </button>
        </div>
      </div>

      {/* Side Info Panel - Appears on Hover */}
      <AnimatePresence>
        {hoveredLocation && (
            <motion.div 
                initial={{ opacity: 0, x: 40, filter: 'blur(10px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: 40, filter: 'blur(10px)' }}
                className="absolute top-20 right-6 z-20 w-80 hud-glass border-cyan-500/20 bg-black/80 backdrop-blur-xl p-0 overflow-hidden pointer-events-none shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
                {/* Thumbnail Preview */}
                <div className="relative aspect-video overflow-hidden border-b border-white/5">
                    <img 
                        src={hoveredLocation.thumbnailUrl} 
                        alt={hoveredLocation.title} 
                        className="w-full h-full object-cover grayscale brightness-125"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                    <div className="absolute top-4 left-4">
                        <div className="px-2 py-1 bg-cyan-500 text-black text-[7px] font-mono font-black uppercase tracking-widest">
                            LIVE_PREVIEW
                        </div>
                    </div>
                    {/* Scanline overlay */}
                    <div className="absolute inset-0 scanline opacity-20 pointer-events-none"></div>
                </div>

                <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                        <span className="text-[8px] font-mono text-cyan-500 uppercase tracking-widest">OBJ_METADATA // ARCHIVE_04</span>
                        <div className="flex gap-1">
                            <div className="w-1.5 h-1.5 bg-cyan-500 animate-pulse"></div>
                            <div className="w-1.5 h-1.5 bg-cyan-500/30"></div>
                        </div>
                    </div>
                    
                    <h4 className="text-lg font-display font-black text-white uppercase tracking-tight mb-2 leading-none">{hoveredLocation.title}</h4>
                    
                    <div className="flex items-center gap-3 mb-6">
                        <div className="px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/30 text-[7px] font-mono text-cyan-400 uppercase tracking-widest">
                            {hoveredLocation.type || 'STATIONARY_NODE'}
                        </div>
                        <div className="h-3 w-px bg-white/10"></div>
                        <span className="text-[8px] font-mono text-slate-500 tracking-wider">
                            {hoveredLocation.lat.toFixed(4)}° S / {hoveredLocation.lng.toFixed(4)}° E
                        </span>
                    </div>

                    <p className="text-[10px] text-slate-400 font-light leading-relaxed italic line-clamp-4 mb-8">
                        "{hoveredLocation.description || "Telemetry data stream pending. Establishing spatial link to local terrain buffers for high-fidelity extraction."}"
                    </p>

                    <div className="space-y-3">
                        <div className="flex justify-between items-end">
                            <span className="text-[7px] font-mono text-slate-600 uppercase tracking-widest">Signal_Integrity</span>
                            <span className="text-[9px] font-mono text-cyan-400">98% OPTIMAL</span>
                        </div>
                        <div className="w-full h-[3px] bg-white/5 relative overflow-hidden">
                            <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: '98%' }}
                                className="absolute left-0 top-0 h-full bg-cyan-500 shadow-[0_0_10px_cyan]"
                            />
                        </div>
                        <div className="flex justify-between items-center text-[7px] font-mono text-slate-700 uppercase tracking-widest">
                            <span>Sector: Maluti_Alpha</span>
                            <span>LOD: High</span>
                        </div>
                    </div>
                </div>

                {/* Decorative border accent */}
                <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent"></div>
            </motion.div>
        )}
      </AnimatePresence>
      
      {/* Tactical Crosshair Overlay */}
      <div className="absolute inset-0 pointer-events-none z-[400]">
          <div 
              className="absolute w-px h-full bg-cyan-500/20 left-[var(--mouse-x)] top-0 transition-[left] duration-75"
              style={{ left: 'var(--mouse-x, -100px)' }}
          ></div>
          <div 
              className="absolute h-px w-full bg-cyan-500/20 top-[var(--mouse-y)] left-0 transition-[top] duration-75"
              style={{ top: 'var(--mouse-y, -100px)' }}
          ></div>
          <div 
              className="absolute w-10 h-10 border border-cyan-500/30 -ml-5 -mt-5 transition-all duration-75"
              style={{ left: 'var(--mouse-x, -100px)', top: 'var(--mouse-y, -100px)' }}
          >
              <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-cyan-500"></div>
              <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-cyan-500"></div>
              <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-cyan-500"></div>
              <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-cyan-500"></div>
          </div>
          {/* Range Finder Metadata */}
          <div 
              className="absolute ml-6 mt-6 p-2 bg-black/60 border border-white/5 hud-glass border-cyan-500/10 pointer-events-none"
              style={{ left: 'var(--mouse-x, -100px)', top: 'var(--mouse-y, -100px)' }}
          >
              <p className="text-[7px] font-mono text-cyan-400/60 uppercase tracking-widest leading-none mb-1">Target_Acq</p>
              <p className="text-[9px] font-mono text-white/40 tracking-[0.2em] leading-none">POS: SCANNING...</p>
          </div>
      </div>

      <MapContainer 
        center={[-29.3516, 27.6711]} 
        zoom={15} 
        zoomControl={false}
        scrollWheelZoom={true} // Enabled for better interaction
        className={`w-full h-full transition-all duration-1000 ${viewMode === 'grid' ? 'grayscale opacity-60 cursor-crosshair' : 'brightness-75 contrast-125 cursor-crosshair'}`}
        style={{ background: '#050505' }}
      >
        <TourController isActive={isTouring} currentTarget={locations[tourIndex]} />
        {viewMode === 'grid' ? (
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
        ) : (
            <TileLayer
                attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EBP, and the GIS User Community'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
        )}
        {locations.map((loc) => (
          <Marker 
            key={loc.id} 
            position={[loc.lat, loc.lng]}
            icon={tacticalIcon}
            eventHandlers={{
              click: () => {
                navigate(`/experience/${loc.id}`);
              },
              mouseover: () => {
                setHoveredLocation(loc);
              },
              mouseout: () => {
                setHoveredLocation(null);
              }
            }}
          >
            <Popup className="custom-popup">
              <div className="p-3 bg-black border border-cyan-500/40 text-white min-w-[180px] corner-accents">
                <div className="relative aspect-video mb-3 overflow-hidden border border-white/5">
                    <img src={loc.thumbnailUrl} alt={loc.title} className="w-full h-full object-cover opacity-80" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                    <div className="absolute top-2 right-2">
                         <div className="w-2 h-2 bg-cyan-500 rounded-full animate-ping"></div>
                    </div>
                </div>
                <h4 className="text-[11px] font-black uppercase tracking-widest text-cyan-400 mb-1">{loc.title}</h4>
                <p className="text-[8px] text-slate-500 uppercase tracking-widest mb-3">Sync_Level: High_Def</p>
                <div className="flex gap-2">
                    <div 
                        onClick={(e) => { e.stopPropagation(); navigate(`/experience/${loc.id}`); }}
                        className="flex-grow text-center py-2 bg-cyan-500 text-black text-[9px] font-black uppercase tracking-widest cursor-pointer hover:bg-white transition-colors"
                    >
                        Initialize
                    </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
        <SetViewOnClick animateRef={true} />
      </MapContainer>

      {/* Grid Scan Line Effect */}
      <div className="absolute top-0 left-0 w-full h-[2px] bg-cyan-400/10 pointer-events-none animate-[scan_6s_linear_infinite] z-30"></div>

      {/* Tactical Map Footer */}
      <div className="absolute bottom-0 left-0 w-full z-10 p-6 pointer-events-none flex justify-between items-end bg-gradient-to-t from-black/80 to-transparent">
        <div className="flex gap-10">
            <div className="flex flex-col">
                <span className="text-[7px] font-mono text-slate-600 uppercase tracking-widest">Map_Boundaries</span>
                <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider">LSO_S_ALPHA_9.0</span>
            </div>
            <div className="flex flex-col">
                <span className="text-[7px] font-mono text-slate-600 uppercase tracking-widest">Projection</span>
                <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider">WGS-84_CYBERNAV</span>
            </div>
        </div>
        <div className="flex flex-col items-end">
            <span className="text-[7px] font-mono text-slate-600 uppercase tracking-widest leading-none mb-2">Interactive_Spatial_Core</span>
            <div className="flex gap-1">
                {[...Array(12)].map((_, i) => (
                    <div key={i} className="w-[3px] h-[3px] bg-cyan-500/20"></div>
                ))}
            </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .leaflet-container { background: #050505 !important; }
        .leaflet-popup-content-wrapper { background: #000 !important; border: 1px solid rgba(34, 211, 238, 0.4) !important; border-radius: 0 !important; padding: 0 !important; }
        .leaflet-popup-content { margin: 0 !important; width: auto !important; }
        .leaflet-popup-tip { background: #000 !important; border: 1px solid rgba(34, 211, 238, 0.4) !important; border-top: 0; border-left: 0; }
        .custom-popup .leaflet-popup-close-button { color: #22d3ee !important; padding: 10px !important; }
        
        .leaflet-marker-icon {
            filter: drop-shadow(0 0 5px rgba(34, 211, 238, 0.8));
            transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        .leaflet-marker-icon:hover {
            transform: scale(1.4) translateY(-5px) !important;
            filter: drop-shadow(0 0 15px rgba(34, 211, 238, 1));
        }

        @keyframes scan {
            0% { top: 0; opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { top: 100%; opacity: 0; }
        }
      `}} />
    </div>
  );
}
