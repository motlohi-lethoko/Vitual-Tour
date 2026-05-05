import { Unity, useUnityContext } from "react-unity-webgl";
import { motion, AnimatePresence } from "motion/react";
import { Box, Loader2, AlertCircle } from "lucide-react";
import Loader3D from "./Loader3D";
import { useEffect, useState } from "react";

interface UnitySimulationProps {
  config: {
    loaderUrl: string;
    dataUrl: string;
    frameworkUrl: string;
    codeUrl: string;
  };
}

export default function UnitySimulation({ config }: UnitySimulationProps) {
  const [loadError, setLoadError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<{[key: string]: string}>({});

  const { unityProvider, isLoaded, loadingProgression } = useUnityContext({
    loaderUrl: config.loaderUrl,
    dataUrl: config.dataUrl,
    frameworkUrl: config.frameworkUrl,
    codeUrl: config.codeUrl,
    webglContextAttributes: {
        preserveDrawingBuffer: true,
    }
  });

  // Perform basic reachability check for build assets
  useEffect(() => {
    async function checkAssets() {
        const assets = {
            loader: config.loaderUrl,
            data: config.dataUrl,
            framework: config.frameworkUrl,
            wasm: config.codeUrl
        };
        
        const results: {[key: string]: string} = {};
        for (const [key, url] of Object.entries(assets)) {
            if (!url) {
                results[key] = "URL_MISSING";
                continue;
            }
            try {
                const res = await fetch(url, { method: 'HEAD' });
                results[key] = res.ok ? "ONLINE" : `ERROR_${res.status}`;
            } catch (err) {
                results[key] = "FETCH_FAILED";
            }
        }
        setDiagnostics(results);
    }
    if (config.loaderUrl) checkAssets();
  }, [config]);

  // Handle critical loading timeouts or errors
  useEffect(() => {
     let lastProgression = -1;
     let stagnantCycles = 0;
     
     const checkProgress = setInterval(() => {
        if (isLoaded) {
            clearInterval(checkProgress);
            return;
        }

        if (loadingProgression > lastProgression) {
            lastProgression = loadingProgression;
            stagnantCycles = 0;
            return;
        }

        stagnantCycles++;
        
        // If progress is stuck at a point for > 30 seconds
        if (stagnantCycles >= 30) {
            const offline = Object.entries(diagnostics).filter(([_, status]) => status !== "ONLINE" && status !== "URL_MISSING");
            if (offline.length > 0) {
                setLoadError(`Synchronization failed. Asset unreachable: ${offline[0][0]} (${offline[0][1]})`);
            } else {
                setLoadError(`Synchronization stalled at ${Math.round(loadingProgression * 100)}%. This often indicates a missing GZIP/Brotli header or a corrupt build file.`);
            }
            clearInterval(checkProgress);
        }
     }, 1000); // Check every second

     return () => clearInterval(checkProgress);
  }, [isLoaded, loadingProgression, diagnostics]);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden border border-white/5">
      <AnimatePresence>
        {!isLoaded && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black"
          >
            <div className="absolute inset-0 opacity-40">
                <Loader3D progression={loadingProgression} />
            </div>

            <div className="relative z-10 w-80 space-y-4 text-center bg-black/60 backdrop-blur-md p-8 border border-white/5">
                {loadError ? (
                    <div className="space-y-4">
                        <AlertCircle size={32} className="text-red-500 mx-auto" />
                        <p className="text-[10px] font-mono text-red-500 uppercase tracking-widest">{loadError}</p>
                        <div className="bg-red-500/10 border border-red-500/20 p-4 space-y-2 text-left">
                            {Object.entries(diagnostics).map(([key, status]) => (
                                <div key={key} className="flex justify-between items-center text-[8px] font-mono uppercase">
                                    <span className="text-slate-500">{key}:</span>
                                    <span className={status === 'ONLINE' ? 'text-emerald-500' : 'text-red-500'}>{status}</span>
                                </div>
                            ))}
                        </div>
                        <button 
                            onClick={() => window.location.reload()}
                            className="text-[9px] font-mono text-slate-400 hover:text-white uppercase underline"
                        >
                            Hard_Reload
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="flex justify-between items-end mb-1">
                            <span className="text-[9px] font-mono text-cyan-500 uppercase tracking-[0.3em]">Simulation_Init</span>
                            <span className="text-xs font-mono text-white">{Math.round(loadingProgression * 100)}%</span>
                        </div>
                        <div className="h-1 w-full bg-white/5 relative overflow-hidden">
                            <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${loadingProgression * 100}%` }}
                                className="h-full bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.5)]"
                            />
                        </div>
                        <p className="text-[8px] font-mono text-slate-500 uppercase tracking-widest leading-relaxed">
                            {loadingProgression < 0.3 ? "Decrypting Simulation Stream..." : "Optimizing Mesh Memory Tiers..."}
                        </p>
                    </>
                )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full h-full">
        <Unity 
            unityProvider={unityProvider} 
            style={{ width: '100%', height: '100%', outline: 'none' }}
            devicePixelRatio={Math.min(window.devicePixelRatio, 2)}
        />
      </div>

      {/* Real-time Telemetry HUD */}
      <div className="absolute top-6 left-6 z-10 pointer-events-none">
          <div className="flex items-center gap-3 px-4 py-2 bg-black/40 border border-white/10 backdrop-blur-sm">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_5px_emerald]"></div>
              <span className="text-[9px] font-mono text-white uppercase tracking-widest font-bold">Simulation_Stable</span>
          </div>
      </div>
    </div>
  );
}
