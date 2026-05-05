import { useState, useEffect, useRef } from "react";
import { collection, query, getDocs, doc, deleteDoc, updateDoc, setDoc, serverTimestamp, onSnapshot, orderBy, limit } from "firebase/firestore";
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { motion, AnimatePresence } from "motion/react";
import JSZip from "jszip";
import { 
  Plus, 
  Trash2, 
  Edit3, 
  LayoutDashboard, 
  Users, 
  Database, 
  Activity, 
  Settings, 
  LogOut,
  ShieldAlert,
  Save,
  X,
  PlusCircle,
  Globe,
  Star,
  Map as MapIcon,
  Search,
  CheckCircle,
  AlertCircle,
  Upload,
  FileCode,
  FileJson,
  FileText,
  Loader2,
  Package
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import UnitySimulation from "../components/UnitySimulation";

interface Experience {
  id: string;
  title: string;
  description: string;
  unityUrl: string;
  thumbnailUrl: string;
  levelRequired: string;
  type: string;
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'assets' | 'entities' | 'quests' | 'builds' | 'system'>('overview');
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [quests, setQuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const isSavingRef = useRef(false);
  const [systemConfig, setSystemConfig] = useState<{ heroUnityConfig?: any }>({});
  
  // Build Library State
  const [builds, setBuilds] = useState<any[]>([]);
  
  // ZIP Upload State
  const [isProcessingZip, setIsProcessingZip] = useState(false);
  const [zipContents, setZipContents] = useState<{name: string, type: string}[]>([]);
  const [extractedUrls, setExtractedUrls] = useState<{[key: string]: string}>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [customId, setCustomId] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    unityUrl: "",
    thumbnailUrl: "",
    levelRequired: "free",
    type: "unity"
  });

  const [systemFormData, setSystemFormData] = useState({
    heroTitle: "360° Unity Flyover",
    heroDescription: "High-Altitude Aerial Simulation",
    loaderUrl: "",
    dataUrl: "",
    frameworkUrl: "",
    codeUrl: "",
    isLocked: true
  });

  const [questFormData, setQuestFormData] = useState({
    title: "",
    description: "",
    xpReward: 500,
    type: "visit",
    targetExperienceId: ""
  });
  
  const navigate = useNavigate();

  useEffect(() => {
    // Experiences
    const expQ = query(collection(db, "experiences"), orderBy("createdAt", "desc"));
    const expUnsub = onSnapshot(expQ, (snapshot) => {
      const exps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Experience));
      setExperiences(exps);
      if (!isSavingRef.current) setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "experiences");
      if (!isSavingRef.current) setLoading(false);
    });

    // Users
    const userQ = query(collection(db, "users"), limit(50)); // Increased limit
    const userUnsub = onSnapshot(userQ, (snapshot) => {
      const uList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(uList);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "users");
    });

    // Quests
    const questQ = query(collection(db, "quests"), orderBy("createdAt", "desc"));
    const questUnsub = onSnapshot(questQ, (snapshot) => {
      const qList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setQuests(qList);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "quests");
    });

    // Builds Library
    const buildQ = query(collection(db, "builds"), orderBy("createdAt", "desc"));
    const buildUnsub = onSnapshot(buildQ, (snapshot) => {
      const bs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setBuilds(bs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "builds");
    });

    // System Config
    const configUnsub = onSnapshot(doc(db, "config", "system"), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setSystemConfig(data);
        setSystemFormData({
            heroTitle: data.heroUnityConfig?.title || "360° Unity Flyover",
            heroDescription: data.heroUnityConfig?.description || "High-Altitude Aerial Simulation",
            loaderUrl: data.heroUnityConfig?.loaderUrl || "",
            dataUrl: data.heroUnityConfig?.dataUrl || "",
            frameworkUrl: data.heroUnityConfig?.frameworkUrl || "",
            codeUrl: data.heroUnityConfig?.codeUrl || "",
            isLocked: data.heroUnityConfig?.isLocked ?? true
        });
      }
      if (!isSavingRef.current) setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "config/system");
      if (!isSavingRef.current) setLoading(false);
    });

    return () => { expUnsub(); userUnsub(); questUnsub(); configUnsub(); buildUnsub(); };
  }, []);

  const hasUnityBuild = !!(systemConfig?.heroUnityConfig?.loaderUrl && systemConfig?.heroUnityConfig?.dataUrl);

  const handleSystemSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    isSavingRef.current = true;
    try {
        const docRef = doc(db, "config", "system");
        await setDoc(docRef, {
            heroUnityConfig: {
                title: systemFormData.heroTitle,
                description: systemFormData.heroDescription,
                loaderUrl: systemFormData.loaderUrl,
                dataUrl: systemFormData.dataUrl,
                frameworkUrl: systemFormData.frameworkUrl,
                codeUrl: systemFormData.codeUrl,
                isLocked: systemFormData.isLocked
            },
            updatedAt: serverTimestamp()
        }, { merge: true });
        
        alert("SUCCESS: System protocol updated. The user dashboard is now using the new configuration.");
    } catch (err) {
        console.error("System save error:", err);
        alert("ERROR: Failed to save system configuration. Check permissions.");
    } finally {
        isSavingRef.current = false;
        setLoading(false);
    }
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.zip')) {
        alert("Invalid file format. Please upload a .zip archive.");
        return;
    }

    setIsProcessingZip(true);
    try {
        const zip = new JSZip();
        const contents = await zip.loadAsync(file);
        const files: {name: string, type: string}[] = [];
        
        let loader = "";
        let data = "";
        let framework = "";
        let wasm = "";

        // Iterate through ZIP and find WebGL files
        for (const [fullPath, zipFile] of Object.entries(contents.files)) {
            if (zipFile.dir) continue;
            
            const name = fullPath.split('/').pop() || "";
            files.push({ name, type: name.split('.').pop() || "unknown" });

            // Detect Unity files by robust pattern (handles compression extensions too)
            const lowerPath = fullPath.toLowerCase();
            if (lowerPath.includes('.loader.js')) loader = fullPath;
            if (lowerPath.includes('.data')) data = fullPath;
            if (lowerPath.includes('.framework.js')) framework = fullPath;
            if (lowerPath.includes('.wasm')) wasm = fullPath;
        }

        setZipContents(files);
        
        // --- NEW: Upload to Server ---
        const formDataUpload = new FormData();
        formDataUpload.append('zip', file);
        
        console.log("Starting build upload to server storage...");
        let uploadResponse;
        try {
            uploadResponse = await fetch('/api/admin/upload-build', {
                method: 'POST',
                body: formDataUpload,
            });
        } catch (fetchErr) {
            console.error("Fetch Network Error:", fetchErr);
            throw new Error(`Network Error: Server unreachable or file too large. Status: ${JSON.stringify(fetchErr)}`);
        }

        if (!uploadResponse.ok) {
            const errData = await uploadResponse.json().catch(() => ({ error: 'Unknown server error' }));
            throw new Error(`Upload Failed: ${errData.error || uploadResponse.statusText}`);
        }

        const uploadResult = await uploadResponse.json();
        console.log("Upload Success:", uploadResult);

        // Map files to find the correct deep paths if inside subfolders
        const findRelPath = (suffix: string) => {
            const found = uploadResult.files.find((f: string) => f.toLowerCase().endsWith(suffix.toLowerCase()));
            return found ? `${uploadResult.basePath}/${found}` : "";
        };

        const finalLoader = findRelPath('.loader.js');
        const finalData = findRelPath('.data') || findRelPath('.data.gz') || findRelPath('.data.br') || findRelPath('.data.unityweb');
        const finalFramework = findRelPath('.framework.js') || findRelPath('.framework.js.gz') || findRelPath('.framework.js.br') || findRelPath('.framework.js.unityweb');
        const finalWasm = findRelPath('.wasm') || findRelPath('.wasm.gz') || findRelPath('.wasm.br') || findRelPath('.wasm.unityweb');

        // Use the found filenames to build the manifest
        const buildManifest = {
            name: file.name,
            version: `v${new Date().getTime().toString().slice(-4)}`,
            buildId: uploadResult.buildId,
            loaderUrl: finalLoader,
            dataUrl: finalData,
            frameworkUrl: finalFramework,
            codeUrl: finalWasm,
            files: files,
            createdAt: serverTimestamp()
        };

        // Save to Build Library
        await setDoc(doc(collection(db, "builds")), buildManifest);

        // Auto-populate form for immediate preview/activation flow
        setSystemFormData(prev => ({
            ...prev,
            loaderUrl: buildManifest.loaderUrl || prev.loaderUrl,
            dataUrl: buildManifest.dataUrl || prev.dataUrl,
            frameworkUrl: buildManifest.frameworkUrl || prev.frameworkUrl,
            codeUrl: buildManifest.codeUrl || prev.codeUrl,
        }));

        alert(`ZIP Processed & Saved to Library as ${uploadResult.buildId}.\n\nIDENTIFIED:\n- Loader: ${finalLoader || 'MISSING'}\n- Data: ${finalData || 'MISSING'}\n\nGo to "Builds" tab to activate this version.`);
    } catch (err) {
        console.error("ZIP Error:", err);
        alert("Failed to process ZIP archive.");
    } finally {
        setIsProcessingZip(false);
    }
  };

  const selectBuild = (build: any) => {
    setSystemFormData(prev => ({
        ...prev,
        loaderUrl: build.loaderUrl,
        dataUrl: build.dataUrl,
        frameworkUrl: build.frameworkUrl,
        codeUrl: build.codeUrl,
    }));
    alert(`Build ${build.name} selected. Ensure to Commit changes to update the live system.`);
  };

  const deleteBuild = async (build: any) => {
    if (!confirm(`Are you sure you want to purge build "${build.name}" (${build.buildId}) from the library?`)) return;
    try {
        setLoading(true);
        // Delete from server storage
        if (build.buildId) {
            await fetch(`/api/admin/builds/${build.buildId}`, { method: 'DELETE' });
        }
        // Delete from Firestore
        await deleteDoc(doc(db, "builds", build.id));
        alert("Build decommissioned successfully.");
    } catch (err) {
        console.error("Delete build error:", err);
        alert("Failed to purge build assets.");
    } finally {
        setLoading(false);
    }
  };

  const handleQuestSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const id = questFormData.title.toLowerCase().trim().replace(/\s+/g, '-');
      await setDoc(doc(db, "quests", id), {
        ...questFormData,
        xpReward: Number(questFormData.xpReward),
        createdAt: serverTimestamp()
      });
      setIsAdding(false);
      setQuestFormData({
        title: "",
        description: "",
        xpReward: 500,
        type: "visit",
        targetExperienceId: ""
      });
    } catch (err) {
      console.error("Quest save error:", err);
    } finally {
      setLoading(false);
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    await updateDoc(doc(db, "users", userId), { role: newRole });
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, "experiences", editingId), {
          ...formData,
          updatedAt: serverTimestamp()
        });
        setEditingId(null);
      } else {
        const id = customId.trim() || formData.title.toLowerCase().trim().replace(/\s+/g, '-');
        if (!id) throw new Error("ID or Title is required to generate node ID");
        
        await setDoc(doc(db, "experiences", id), {
          ...formData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        setIsAdding(false);
      }
      setFormData({
        title: "",
        description: "",
        unityUrl: "",
        thumbnailUrl: "",
        levelRequired: "free",
        type: "unity"
      });
      setCustomId("");
    } catch (err) {
      console.error("Save error:", err);
      alert("Error saving: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this experience?")) {
      await deleteDoc(doc(db, "experiences", id));
    }
  };

  const startEdit = (exp: Experience) => {
    setEditingId(exp.id);
    setFormData({
      title: exp.title,
      description: exp.description,
      unityUrl: exp.unityUrl,
      thumbnailUrl: exp.thumbnailUrl,
      levelRequired: exp.levelRequired,
      type: exp.type
    });
    setIsAdding(true);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      {/* Sidebar Navigation */}
      <aside className="w-72 border-r border-white/5 flex flex-col bg-black/50 backdrop-blur-2xl">
        <div className="p-8 border-b border-white/5 mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-2 h-2 bg-amber-500 animate-pulse"></div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-[0.4em]">Root_Command // v4.0</span>
          </div>
          <h1 className="text-2xl font-display font-black uppercase tracking-tighter text-amber-500">
            Admin_<span className="text-white italic">Nexus</span>
          </h1>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {[
            { icon: LayoutDashboard, label: "Overview", id: 'overview' },
            { icon: Database, label: "Assets", id: 'assets' },
            { icon: Users, label: "Entities", id: 'entities' },
            { icon: Star, label: "Quests", id: 'quests' },
            { icon: Package, label: "Build_Library", id: 'builds' },
            { icon: Settings, label: "Kernel_Config", id: 'system' },
          ].map((item, i) => (
            <button 
              key={i}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center gap-4 px-6 py-4 text-[10px] uppercase font-mono font-bold tracking-widest transition-all ${activeTab === item.id ? 'bg-amber-500/10 text-amber-500 border-l-2 border-amber-500' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}
            >
              <item.icon size={16} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-8 border-t border-white/5">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-6 py-4 text-[10px] uppercase font-mono font-bold tracking-widest text-red-500 hover:bg-red-500/10 transition-all border border-red-500/20"
          >
            <LogOut size={16} />
            Terminate_Session
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        <header className="p-8 border-b border-white/5 flex justify-between items-center bg-black/20 sticky top-0 z-20 backdrop-blur-md">
          <div>
            <h2 className="text-3xl font-display font-black uppercase tracking-tighter mb-1">
              {activeTab === 'overview' && 'System_Overview'}
              {activeTab === 'assets' && 'Experience_Management'}
              {activeTab === 'entities' && 'Entity_Command'}
              {activeTab === 'quests' && 'Quest_Sequencing'}
              {activeTab === 'builds' && 'Voxel_Library'}
              {activeTab === 'system' && 'Kernel_Configuration'}
            </h2>
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-[0.2em]">
              {activeTab === 'overview' && 'Real-time telemetry and network status'}
              {activeTab === 'assets' && 'Deploying and modifying spatial historical nodes'}
              {activeTab === 'entities' && 'Managing user identities and privileges'}
              {activeTab === 'quests' && 'Implementing global cultural challenges'}
              {activeTab === 'builds' && 'Archive of compiled WebGL simulation builds'}
              {activeTab === 'system' && ' kernel protocols and global manifests'}
            </p>
          </div>
          {(activeTab === 'assets' || activeTab === 'quests') && (
            <button 
              onClick={() => { setIsAdding(true); setEditingId(null); }}
              className="group flex items-center gap-3 px-8 py-4 bg-amber-600 text-black font-black text-[10px] uppercase tracking-[0.3em] hover:bg-amber-500 transition-all shadow-[0_0_30px_rgba(245,158,11,0.2)]"
            >
              <PlusCircle size={16} />
              {activeTab === 'assets' ? 'Initialize_Node' : 'New_Quest'}
            </button>
          )}
        </header>

        <div className="p-12">
          {activeTab === 'overview' && (
            <>
              {/* Quick Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-16">
                {[
                  { label: "Active_Nodes", value: experiences.length, color: "text-amber-500", icon: Globe },
                  { label: "Total_Entities", value: users.length, color: "text-cyan-400", icon: Users },
                  { label: "Quest_Success", value: "84%", color: "text-emerald-400", icon: Star },
                  { label: "System_Health", value: "Optimal", color: "text-indigo-400", icon: CheckCircle },
                ].map((stat, i) => (
                  <div key={i} className="hud-glass p-8 border-white/5 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-all">
                        <stat.icon size={60} />
                    </div>
                    <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-2">{stat.label}</p>
                    <p className={`text-4xl font-display font-black ${stat.color}`}>{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                 <div className="hud-glass p-10 border-white/5 relative group overflow-hidden">
                    <div className="absolute inset-0 bg-amber-500/5 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div className="relative z-10">
                        <h3 className="text-xl font-display font-black uppercase mb-6 flex items-center gap-4">
                            <Activity className="text-amber-500" /> Administrative_Logs
                        </h3>
                        <div className="space-y-4">
                           {[1,2,3,4].map(i => (
                               <div key={i} className="flex justify-between items-center py-3 border-b border-white/5">
                                   <div className="flex flex-col">
                                       <span className="text-[10px] font-mono text-slate-300">ADMIN_ACTION_{i}: NODE_DEPLOYMENT</span>
                                       <span className="text-[8px] font-mono text-slate-600 uppercase tracking-widest">TS: 2026.04.30 15:54:21</span>
                                   </div>
                                   <span className="text-[8px] font-mono text-emerald-400 uppercase tracking-[0.2em]">SUCCESS</span>
                               </div>
                           ))}
                        </div>
                    </div>
                 </div>

                 <div className="hud-glass p-10 border-white/5 relative group overflow-hidden">
                    <div className="relative z-10">
                        <h3 className="text-xl font-display font-black uppercase mb-6 flex items-center gap-4">
                            <ShieldAlert className="text-amber-500" /> System_Alerts
                        </h3>
                        <div className="p-8 bg-red-500/10 border border-red-500/30 flex items-center gap-6">
                            <div className="w-12 h-12 flex items-center justify-center bg-red-500 text-black">
                                <AlertCircle size={24} />
                            </div>
                            <div>
                                <h4 className="text-xs font-mono font-black text-red-500 uppercase tracking-widest mb-1">Grid_Anomaly_Detected</h4>
                                <p className="text-[10px] text-red-500/60 font-mono">Unauthorized access attempt blocked at sector 09. Identity: Anonymous_Link.</p>
                            </div>
                        </div>
                        <div className="mt-8 flex justify-end">
                            <button className="text-[10px] font-mono text-slate-500 hover:text-white uppercase tracking-widest transition-all">Dismiss_All_Warnings</button>
                        </div>
                    </div>
                 </div>
              </div>
            </>
          )}

          {activeTab === 'assets' && (
            <div className="grid grid-cols-1 gap-12">
               {/* Simulation Build Section */}
               <div className="hud-glass border-white/5 overflow-hidden">
                  <div className="p-8 border-b border-white/5 bg-white/5 flex justify-between items-center">
                      <div className="flex items-center gap-4">
                          <Package size={18} className="text-amber-500" />
                          <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.3em]">Simulation_Build_Manifest</h3>
                      </div>
                      <div className="flex gap-2">
                        <span className="px-2 py-0.5 border border-emerald-500/30 text-emerald-400 text-[8px] uppercase tracking-widest leading-none">ACTIVE_DEPLOYMENT</span>
                      </div>
                  </div>
                  <div className="p-8 grid grid-cols-1 md:grid-cols-4 gap-6">
                      {[
                        { label: "Loader", url: systemConfig?.heroUnityConfig?.loaderUrl, icon: FileCode },
                        { label: "Data", url: systemConfig?.heroUnityConfig?.dataUrl, icon: Database },
                        { label: "Framework", url: systemConfig?.heroUnityConfig?.frameworkUrl, icon: FileCode },
                        { label: "Wasm", url: systemConfig?.heroUnityConfig?.codeUrl, icon: FileCode },
                      ].map((asset, i) => (
                        <div key={i} className="p-6 bg-black/40 border border-white/10 group hover:border-amber-500/50 transition-all">
                             <asset.icon size={24} className="text-slate-700 mb-6 group-hover:text-amber-500 transition-colors" />
                             <p className="text-[10px] font-mono font-black text-white uppercase tracking-widest mb-1">{asset.label}</p>
                             <p className="text-[8px] font-mono text-slate-600 truncate">{asset.url || "NULL_POINTER"}</p>
                        </div>
                      ))}
                  </div>
               </div>

               <div className="hud-glass border-white/5 overflow-hidden">
                  <div className="p-8 border-b border-white/5 bg-white/5 flex justify-between items-center">
                      <div className="flex items-center gap-4">
                          <Database size={18} className="text-amber-500" />
                          <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.3em]">Experience_Registry</h3>
                      </div>
                  </div>

                  <div className="overflow-x-auto">
                      <table className="w-full text-left font-mono">
                           <thead className="text-[9px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5">
                              <tr>
                                  <th className="p-8">Experience_ID</th>
                                  <th className="p-8">Type</th>
                                  <th className="p-8">Tier</th>
                                  <th className="p-8 text-right">Actions</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-white/5">
                               {experiences.map((exp) => (
                                   <tr key={exp.id} className="group hover:bg-white/5 transition-colors">
                                       <td className="p-8">
                                           <div className="flex items-center gap-4">
                                              <div className="w-12 h-12 border border-white/10 bg-black overflow-hidden flex-shrink-0 grayscale">
                                                  <img src={exp.thumbnailUrl} alt={exp.title} className="w-full h-full object-cover" />
                                              </div>
                                              <div>
                                                  <p className="text-white font-bold group-hover:text-amber-500 transition-colors uppercase">{exp.title}</p>
                                                  <p className="text-[9px] text-slate-600 truncate max-w-[200px]">{exp.id}</p>
                                              </div>
                                           </div>
                                       </td>
                                       <td className="p-8 text-[10px] uppercase text-slate-400">{exp.type}</td>
                                       <td className="p-8">
                                           <span className={`px-3 py-1 text-[8px] uppercase tracking-widest border ${exp.levelRequired === 'premium' ? 'border-amber-500/40 text-amber-500' : 'border-cyan-500/40 text-cyan-400'}`}>
                                              {exp.levelRequired}
                                           </span>
                                       </td>
                                       <td className="p-8 text-right">
                                           <div className="flex justify-end gap-2">
                                               <button onClick={() => startEdit(exp)} className="w-10 h-10 flex items-center justify-center border border-white/10 hover:border-amber-500 hover:text-amber-500 transition-all">
                                                   <Edit3 size={14} />
                                               </button>
                                               <button onClick={() => handleDelete(exp.id)} className="w-10 h-10 flex items-center justify-center border border-white/10 hover:border-red-500 hover:text-red-500 transition-all">
                                                   <Trash2 size={14} />
                                               </button>
                                           </div>
                                       </td>
                                   </tr>
                               ))}
                           </tbody>
                      </table>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'entities' && (
            <div className="grid grid-cols-1 gap-12">
               <div className="hud-glass border-white/5 overflow-hidden">
                  <div className="p-8 border-b border-white/5 bg-white/5 flex items-center gap-4">
                      <Users size={18} className="text-amber-500" />
                      <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.3em]">Identity_Nexus</h3>
                  </div>

                  <div className="overflow-x-auto">
                      <table className="w-full text-left font-mono">
                           <thead className="text-[9px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5">
                              <tr>
                                  <th className="p-8">Entity_UUID</th>
                                  <th className="p-8">Sync_Level</th>
                                  <th className="p-8">XP_Points</th>
                                  <th className="p-8 text-right">Privilege_Level</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-white/5">
                               {users.map((u) => (
                                   <tr key={u.id} className="group hover:bg-white/5 transition-colors">
                                       <td className="p-8">
                                           <div>
                                               <p className="text-white font-bold group-hover:text-amber-500 transition-colors uppercase">{u.displayName || 'Unknown Terminal'}</p>
                                               <p className="text-[9px] text-slate-600">{u.id}</p>
                                           </div>
                                       </td>
                                       <td className="p-8 text-[10px] uppercase text-slate-400">LVL_{u.level || 1}</td>
                                       <td className="p-8 text-[10px] uppercase text-slate-400">{u.xp || 0} XP</td>
                                       <td className="p-8 text-right">
                                           <div className="flex justify-end gap-4">
                                               <button 
                                                    onClick={() => updateUserRole(u.id, u.role === 'admin' ? 'user' : 'admin')}
                                                    className={`px-4 py-2 border text-[8px] uppercase tracking-widest transition-all ${u.role === 'admin' ? 'bg-amber-500 border-amber-400 text-black' : 'border-white/10 text-slate-500 hover:text-white hover:border-white/30'}`}
                                               >
                                                   {u.role === 'admin' ? 'ADMIN_ACCESS' : 'USER_LEVEL'}
                                               </button>
                                           </div>
                                       </td>
                                   </tr>
                               ))}
                           </tbody>
                      </table>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'quests' && (
            <div className="grid grid-cols-1 gap-12">
               <div className="hud-glass border-white/5 overflow-hidden">
                  <div className="p-8 border-b border-white/5 bg-white/5 flex items-center gap-4">
                      <Star size={18} className="text-amber-500" />
                      <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.3em]">Quest_Matrix</h3>
                  </div>

                  <div className="overflow-x-auto">
                      <table className="w-full text-left font-mono">
                           <thead className="text-[9px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5">
                              <tr>
                                  <th className="p-8">Sequence_ID</th>
                                  <th className="p-8">Reward_XP</th>
                                  <th className="p-8">Protocol</th>
                                  <th className="p-8 text-right">Status</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-white/5">
                               {quests.map((q) => (
                                   <tr key={q.id} className="group hover:bg-white/5 transition-colors">
                                       <td className="p-8">
                                           <div>
                                               <p className="text-white font-bold group-hover:text-amber-500 transition-colors uppercase">{q.title}</p>
                                               <p className="text-[9px] text-slate-600">{q.id}</p>
                                           </div>
                                       </td>
                                       <td className="p-8 text-[10px] text-amber-500">+{q.xpReward} XP</td>
                                       <td className="p-8 text-[10px] uppercase text-slate-400">{q.type}</td>
                                       <td className="p-8 text-right">
                                           <span className="px-3 py-1 border border-emerald-500/30 text-emerald-400 text-[8px] uppercase tracking-widest">ACTIVE_NODE</span>
                                       </td>
                                   </tr>
                               ))}
                           </tbody>
                      </table>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'builds' && (
            <div className="grid grid-cols-1 gap-12 text-white">
               <div className="hud-glass p-8 border-white/5 border-dashed border-2 flex flex-col items-center justify-center bg-white/5 space-y-6">
                    <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                        <Upload className="text-amber-500 animate-bounce" size={24} />
                    </div>
                    <div className="text-center">
                        <h4 className="text-sm font-mono font-black uppercase tracking-widest mb-2">Ingest_New_Simulation</h4>
                        <p className="text-[10px] text-slate-500 font-mono">Select a Unity WebGL .zip archive to add it to the global archive.</p>
                    </div>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleZipUpload} 
                        className="hidden" 
                        accept=".zip"
                    />
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isProcessingZip}
                        className="px-10 py-5 bg-amber-500 text-black font-black text-[11px] uppercase tracking-[0.4em] hover:bg-amber-400 transition-all flex items-center gap-4 group"
                    >
                        {isProcessingZip ? <Loader2 size={16} className="animate-spin" /> : <Package size={16} className="group-hover:-translate-y-1 transition-transform" />}
                        Batch_Upload_Archive
                    </button>
               </div>

               <div className="hud-glass border-white/5 overflow-hidden">
                  <div className="p-8 border-b border-white/5 bg-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                          <Database size={18} className="text-amber-500" />
                          <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.3em]">Build_Library_Manifest</h3>
                      </div>
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">{builds.length} NODES_OFFLINE</span>
                  </div>

                  <div className="overflow-x-auto">
                      <table className="w-full text-left font-mono">
                           <thead className="text-[9px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5">
                               <tr>
                                   <th className="p-8">Node_Identity</th>
                                   <th className="p-8">Manifest_Health</th>
                                   <th className="p-8">Temporal_Sync</th>
                                   <th className="p-8 text-right">Operational_Status</th>
                               </tr>
                           </thead>
                           <tbody className="divide-y divide-white/5">
                                {builds.map((build: any) => {
                                    const isActive = systemConfig?.heroUnityConfig?.loaderUrl === build.loaderUrl;
                                    return (
                                        <tr key={build.id} className={`group hover:bg-white/5 transition-colors ${isActive ? 'bg-amber-500/5' : ''}`}>
                                            <td className="p-8">
                                                <div>
                                                    <p className="text-white font-bold group-hover:text-amber-500 transition-colors uppercase">{build.name}</p>
                                                    <p className="text-[9px] text-amber-600 font-black tracking-widest">ID: {build.buildId} <span className="text-slate-600 ml-2">[{build.version}]</span></p>
                                                </div>
                                            </td>
                                            <td className="p-8">
                                                <div className="flex gap-2">
                                                    {[
                                                        { label: 'Loader', key: 'loaderUrl' },
                                                        { label: 'Data', key: 'dataUrl' },
                                                        { label: 'Core', key: 'frameworkUrl' },
                                                        { label: 'Wasm', key: 'codeUrl' }
                                                    ].map((asset, i) => (
                                                        <div 
                                                            key={i} 
                                                            className={`w-2 h-2 rounded-full ${build[asset.key] ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]' : 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]'}`}
                                                            title={asset.label}
                                                        ></div>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="p-8 text-[10px] text-slate-400">
                                                {build.createdAt?.toDate ? build.createdAt.toDate().toLocaleString() : 'PENDING_SYNC'}
                                            </td>
                                            <td className="p-8 text-right">
                                                <div className="flex justify-end gap-3">
                                                    {!isActive ? (
                                                        <button 
                                                            onClick={() => selectBuild(build)}
                                                            className="px-4 py-2 border border-amber-500/20 text-amber-500 text-[8px] font-black uppercase tracking-widest hover:bg-amber-500 hover:text-black transition-all"
                                                        >
                                                            Synchronize_to_Kernel
                                                        </button>
                                                    ) : (
                                                        <span className="px-4 py-2 bg-emerald-500 text-black text-[8px] font-black uppercase tracking-widest flex items-center gap-2">
                                                            <CheckCircle size={10} />
                                                            LIVE_DEPLOYMENT
                                                        </span>
                                                    )}
                                                    <button 
                                                        onClick={() => deleteBuild(build)}
                                                        className="w-10 h-10 flex items-center justify-center border border-white/10 text-slate-500 hover:text-red-500 hover:border-red-500 transition-all"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                           </tbody>
                      </table>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
               <div className="hud-glass p-10 border-white/5 space-y-10">
                  <div className="flex justify-between items-start">
                    <h3 className="text-xl font-display font-black uppercase flex items-center gap-4">
                        <LayoutDashboard className="text-amber-500" /> Hero_Simulation_Engine
                    </h3>
                    <div className="flex items-center gap-2">
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleZipUpload} 
                            className="hidden" 
                            accept=".zip"
                        />
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isProcessingZip}
                            className="px-4 py-2 bg-white/5 border border-white/10 text-[9px] font-mono font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2"
                        >
                            {isProcessingZip ? <Loader2 size={12} className="animate-spin" /> : <Package size={12} />}
                            Upload_Build_Zip
                        </button>
                    </div>
                  </div>
                  
                  {zipContents.length > 0 && (
                      <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded">
                          <p className="text-[9px] font-mono text-amber-500 uppercase tracking-widest mb-3">Extracted_Asset_Manifest</p>
                          <div className="max-h-32 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                              {zipContents.map((f, i) => (
                                  <div key={i} className="flex items-center justify-between text-[8px] font-mono text-slate-400">
                                      <span className="truncate">{f.name}</span>
                                      <span className="text-slate-600 uppercase">.{f.type}</span>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}

                    <form onSubmit={handleSystemSave} className="space-y-6">
                      <div className="grid grid-cols-1 gap-6">
                          <div className="space-y-2">
                              <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Simulation_Title</label>
                              <input 
                                  type="text" 
                                  value={systemFormData.heroTitle}
                                  onChange={(e) => setSystemFormData({...systemFormData, heroTitle: e.target.value})}
                                  placeholder="The Fortress of Peace"
                                  className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                              />
                          </div>
                          <div className="space-y-2">
                              <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Context_Summary</label>
                              <input 
                                  type="text" 
                                  value={systemFormData.heroDescription}
                                  onChange={(e) => setSystemFormData({...systemFormData, heroDescription: e.target.value})}
                                  placeholder="Active Simulation: Thaba Bosiu"
                                  className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                              />
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Loader_JS_URL</label>
                            <input 
                                type="text" 
                                value={systemFormData.loaderUrl}
                                onChange={(e) => setSystemFormData({...systemFormData, loaderUrl: e.target.value})}
                                placeholder="/builds/current/Build.loader.js"
                                className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono text-[9px] focus:outline-none focus:border-amber-500/50 transition-all"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Data_URL</label>
                            <input 
                                type="text" 
                                value={systemFormData.dataUrl}
                                onChange={(e) => setSystemFormData({...systemFormData, dataUrl: e.target.value})}
                                placeholder="/builds/current/Build.data"
                                className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono text-[9px] focus:outline-none focus:border-amber-500/50 transition-all"
                            />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Framework_JS_URL</label>
                            <input 
                                type="text" 
                                value={systemFormData.frameworkUrl}
                                onChange={(e) => setSystemFormData({...systemFormData, frameworkUrl: e.target.value})}
                                placeholder="/builds/current/Build.framework.js"
                                className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono text-[9px] focus:outline-none focus:border-amber-500/50 transition-all"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Wasm_Code_URL</label>
                            <input 
                                type="text" 
                                value={systemFormData.codeUrl}
                                onChange={(e) => setSystemFormData({...systemFormData, codeUrl: e.target.value})}
                                placeholder="/builds/current/Build.wasm"
                                className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono text-[9px] focus:outline-none focus:border-amber-500/50 transition-all"
                            />
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-white/5 border border-white/10">
                          <div>
                              <p className="text-[10px] font-mono font-bold uppercase tracking-widest">Monetization_Lock</p>
                              <p className="text-[9px] text-slate-500 font-mono">Require PayPal transaction for access</p>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setSystemFormData({...systemFormData, isLocked: !systemFormData.isLocked})}
                            className={`w-12 h-6 border transition-all relative ${systemFormData.isLocked ? 'bg-amber-500 border-amber-400' : 'bg-white/10 border-white/20'}`}
                          >
                              <div className={`absolute top-0 w-6 h-full bg-white transition-all ${systemFormData.isLocked ? 'right-0' : 'left-0'}`}></div>
                          </button>
                      </div>

                      <div className="flex gap-4">
                        <button 
                            type="button"
                            onClick={() => setSystemFormData({
                                ...systemFormData,
                                loaderUrl: "",
                                dataUrl: "",
                                frameworkUrl: "",
                                codeUrl: ""
                            })}
                            className="flex-1 py-4 border border-white/10 text-white/40 font-mono text-[10px] uppercase tracking-widest hover:bg-white/5 transition-all"
                        >
                            Reset_Paths
                        </button>
                        <button 
                            type="submit" 
                            disabled={loading}
                            className="flex-[2] py-4 bg-amber-600 text-black font-black text-[10px] uppercase tracking-[0.4em] hover:bg-amber-500 transition-all shadow-[0_0_30px_rgba(245,158,11,0.2)]"
                        >
                            {loading ? "Re-Initializing..." : "Commit_Core_Sequence"}
                        </button>
                      </div>
                  </form>

                  {hasUnityBuild && (
                      <div className="pt-6 border-t border-white/5 space-y-4">
                          <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Simulation_Preview</p>
                          <div className="h-[300px] border border-white/10 relative group">
                              <UnitySimulation config={systemConfig.heroUnityConfig} />
                          </div>
                      </div>
                  )}
               </div>

               <div className="space-y-12">
                 <div className="hud-glass p-8 border-white/5">
                    <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                        <Package size={14} className="text-amber-500" /> Build_Registry
                    </h3>
                    <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        {builds.length === 0 && (
                            <p className="text-[10px] font-mono text-slate-500 uppercase text-center p-4">Registry_Empty</p>
                        )}
                        {builds.map((build: any) => (
                          <div key={build.id} className="p-4 bg-black/40 border border-white/5 hover:border-amber-500/30 transition-all flex justify-between items-center group">
                              <div>
                                  <p className="text-[10px] font-mono text-white font-bold uppercase truncate max-w-[120px]">{build.name}</p>
                                  <p className="text-[8px] font-mono text-slate-500 uppercase">{build.version}</p>
                              </div>
                              <div className="flex gap-2">
                                  <button onClick={() => selectBuild(build)} className="p-2 bg-white/5 hover:bg-amber-500 hover:text-black transition-all">
                                      <Edit3 size={10} />
                                  </button>
                                  <button onClick={() => deleteBuild(build)} className="p-2 bg-white/5 hover:bg-red-500 transition-all">
                                      <Trash2 size={10} />
                                  </button>
                              </div>
                          </div>
                        ))}
                    </div>
                 </div>

                 <div className="hud-glass p-8 border-white/5">
                    <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                        <ShieldAlert size={14} className="text-amber-500" /> Security_Status
                    </h3>
                    <div className="p-8 bg-amber-500/5 border border-amber-500/20 text-center">
                        <div className="w-16 h-16 rounded-full border-2 border-amber-500/30 border-t-amber-500 animate-spin mx-auto mb-6"></div>
                        <p className="text-[10px] font-mono text-amber-500 uppercase tracking-widest">Scanning_Global_Encryption_Grid...</p>
                    </div>
                 </div>

                 <div className="hud-glass p-8 border-white/5">
                    <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                        <Activity size={14} className="text-amber-500" /> Kernel_Telemetry
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { l: "Uptime", v: "412.2h" },
                            { l: "Latency", v: "14ms" },
                            { l: "Buffer", v: "4.2GB" },
                            { l: "Threads", v: "256_ACTIVE" }
                        ].map((stat, i) => (
                            <div key={i} className="p-4 bg-white/5 border border-white/5">
                                <p className="text-[8px] font-mono text-slate-500 uppercase mb-1">{stat.l}</p>
                                <p className="text-xs font-mono text-white font-bold">{stat.v}</p>
                            </div>
                        ))}
                    </div>
                 </div>
               </div>
            </div>
          )}
        </div>
      </main>

      {/* Add/Edit Overlay */}
      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/90 backdrop-blur-2xl"
          >
            <motion.div 
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 20 }}
                className="w-full max-w-4xl hud-glass p-12 border-amber-500/30 overflow-y-auto max-h-[90vh]"
            >
                <div className="flex justify-between items-center mb-12">
                     <h3 className="text-4xl font-display font-black uppercase tracking-tighter">
                        {activeTab === 'quests' ? 'Sequencing_Protocol' : (editingId ? "Update_Identity" : "Initialize_Node")}
                     </h3>
                     <button onClick={() => setIsAdding(false)} className="w-12 h-12 flex items-center justify-center border border-white/10 hover:border-red-500 hover:text-red-500 transition-all">
                        <X size={20} />
                     </button>
                </div>

                {activeTab === 'quests' ? (
                    <form onSubmit={handleQuestSave} className="space-y-8">
                        <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Quest_Identifier</label>
                                <input 
                                    type="text" 
                                    value={questFormData.title}
                                    onChange={(e) => setQuestFormData({...questFormData, title: e.target.value})}
                                    required
                                    className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">XP_Reward_Payload</label>
                                <input 
                                    type="number" 
                                    value={questFormData.xpReward}
                                    onChange={(e) => setQuestFormData({...questFormData, xpReward: parseInt(e.target.value)})}
                                    required
                                    className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Condition_Description</label>
                            <textarea 
                                value={questFormData.description}
                                onChange={(e) => setQuestFormData({...questFormData, description: e.target.value})}
                                required
                                rows={3}
                                className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all resize-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Logic_Trigger</label>
                                <select 
                                    value={questFormData.type}
                                    onChange={(e) => setQuestFormData({...questFormData, type: e.target.value as any})}
                                    className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                >
                                    <option value="visit">Site Visitation</option>
                                    <option value="chat">AI Interaction</option>
                                    <option value="secret">Hidden Parameter</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Target_Experience_ID</label>
                                <select 
                                    value={questFormData.targetExperienceId}
                                    onChange={(e) => setQuestFormData({...questFormData, targetExperienceId: e.target.value})}
                                    className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                >
                                    <option value="">N/A (Global)</option>
                                    {experiences.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="flex justify-end gap-6 pt-8">
                            <button 
                                type="button"
                                onClick={() => setIsAdding(false)}
                                className="px-10 py-4 border border-white/20 text-slate-500 font-mono text-[10px] uppercase tracking-widest hover:border-slate-500 hover:text-slate-300 transition-all"
                            >
                                Cancel_Protocol
                            </button>
                            <button 
                                type="submit" 
                                disabled={loading}
                                className="px-12 py-4 bg-amber-600 text-black font-black text-[10px] uppercase tracking-[0.4em] hover:bg-amber-500 transition-all"
                            >
                                {loading ? "Syncing..." : "Commit_Sequence"}
                            </button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={handleSave} className="space-y-8">
                        <div className="grid grid-cols-2 gap-8">
                            {!editingId && (
                                <div className="space-y-2">
                                    <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Experience_ID (e.g. v1, exp1)</label>
                                    <input 
                                        type="text" 
                                        value={customId}
                                        onChange={(e) => setCustomId(e.target.value)}
                                        placeholder="Auto-generated if empty"
                                        className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                    />
                                </div>
                            )}
                            <div className={`space-y-2 ${editingId ? 'col-span-1' : ''}`}>
                                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Display_Heading</label>
                                <input 
                                    type="text" 
                                    value={formData.title}
                                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                                    required
                                    className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                />
                            </div>
                            {editingId && (
                                <div className="space-y-2">
                                    <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Protocol_Type</label>
                                    <select 
                                        value={formData.type}
                                        onChange={(e) => setFormData({...formData, type: e.target.value})}
                                        className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                    >
                                        <option value="unity">Unity Runtime</option>
                                        <option value="google-earth">Google Earth V6</option>
                                        <option value="lidar">LIDAR Extract</option>
                                    </select>
                                </div>
                            )}
                        </div>

                        {!editingId && (
                             <div className="grid grid-cols-1 gap-8">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Protocol_Type</label>
                                    <select 
                                        value={formData.type}
                                        onChange={(e) => setFormData({...formData, type: e.target.value})}
                                        className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                    >
                                        <option value="unity">Unity Runtime</option>
                                        <option value="google-earth">Google Earth V6</option>
                                        <option value="lidar">LIDAR Extract</option>
                                    </select>
                                </div>
                             </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Information_Carrier</label>
                            <textarea 
                                value={formData.description}
                                onChange={(e) => setFormData({...formData, description: e.target.value})}
                                required
                                rows={4}
                                className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all resize-none"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-8">
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Spatial_Asset_URL</label>
                                <input 
                                    type="url" 
                                    value={formData.unityUrl}
                                    onChange={(e) => setFormData({...formData, unityUrl: e.target.value})}
                                    required
                                    className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Visual_Thumbnail_URL</label>
                                <input 
                                    type="url" 
                                    value={formData.thumbnailUrl}
                                    onChange={(e) => setFormData({...formData, thumbnailUrl: e.target.value})}
                                    required
                                    className="w-full bg-black/60 border border-white/10 px-6 py-4 text-white font-mono focus:outline-none focus:border-amber-500/50 transition-all"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-6 pt-8">
                            <button 
                                type="button"
                                onClick={() => setIsAdding(false)}
                                className="px-10 py-4 border border-white/20 text-slate-500 font-mono text-[10px] uppercase tracking-widest hover:border-slate-500 hover:text-slate-300 transition-all"
                            >
                                Discard_Changes
                            </button>
                            <button 
                                type="submit" 
                                disabled={loading}
                                className="px-12 py-4 bg-amber-600 text-black font-black text-[10px] uppercase tracking-[0.4em] hover:bg-amber-500 transition-all"
                            >
                                {loading ? "Deploying..." : (editingId ? "Update_Protocol" : "Commit_Manifest")}
                            </button>
                        </div>
                    </form>
                )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
