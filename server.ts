import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import fs from "fs";
import multer from "multer";
import AdmZip from "adm-zip";
import * as admin from "firebase-admin";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), "temp_uploads");
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 200 * 1024 * 1024 } // 200MB limit
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '100mb' }));
  
  // Security headers - relaxing CSP for Unity WebGL and External scripts (like PayPal)
  app.use(helmet({
    contentSecurityPolicy: false,
  }));

  // Ensure base base builds directory exists
  const BASE_BUILDS_DIR = path.join(process.cwd(), "public", "builds");
  if (!fs.existsSync(BASE_BUILDS_DIR)) {
    fs.mkdirSync(BASE_BUILDS_DIR, { recursive: true });
  }

  // Generic Middleware to serve ALL Unity build versions with correct Compression/Type Headers
  app.use("/builds", (req, res, next) => {
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
    // Support SharedArrayBuffer if used by Unity
    res.set("Cross-Origin-Embedder-Policy", "credentialless");
    res.set("Cross-Origin-Opener-Policy", "same-origin");
    
    const lowerUrl = req.url.toLowerCase();
    
    // 1. Set standard types BEFORE checking compression
    if (lowerUrl.includes(".loader.js")) res.set("Content-Type", "application/javascript");
    else if (lowerUrl.includes(".framework.js")) res.set("Content-Type", "application/javascript");
    else if (lowerUrl.includes(".wasm")) res.set("Content-Type", "application/wasm");
    else if (lowerUrl.includes(".data")) res.set("Content-Type", "application/octet-stream");
    else if (lowerUrl.includes(".unityweb")) res.set("Content-Type", "application/octet-stream");

    // 2. Map Compression Headers
    if (lowerUrl.endsWith(".gz") || lowerUrl.endsWith(".unityweb")) {
      res.set("Content-Encoding", "gzip");
    } else if (lowerUrl.endsWith(".br")) {
      res.set("Content-Encoding", "brotli");
    }
    
    next();
  });

  // Serve the dynamic builds directory
  app.use("/builds", express.static(BASE_BUILDS_DIR, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.wasm')) {
        res.set('Content-Type', 'application/wasm');
      }
    }
  }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Unity Build Upload & Extract - Versioned
  app.post("/api/admin/upload-build", upload.single('zip'), async (req, res) => {
    let tempPath = "";
    try {
      if (!req.file) {
        console.warn("Upload attempt without file");
        return res.status(400).json({ error: "No file uploaded" });
      }

      tempPath = req.file.path;
      // Generate a unique build ID based on timestamp
      const buildId = `build_${Date.now()}`;
      const targetDir = path.join(BASE_BUILDS_DIR, buildId);
      
      console.log(`Processing build ZIP: ${req.file.originalname} -> ${buildId}`);
      
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const zip = new AdmZip(tempPath);
      zip.extractAllTo(targetDir, true);

      // Cleanup temp file
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);

      // List files to find relative paths
      const allFiles = fs.readdirSync(targetDir, { recursive: true }) as string[];
      
      res.json({ 
        success: true, 
        message: "Build uploaded to library",
        buildId: buildId,
        basePath: `/builds/${buildId}`,
        files: allFiles
      });
    } catch (err) {
      console.error("Upload Internal Error:", err);
      if (tempPath && fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
      res.status(500).json({ 
        error: "Internal server error during extraction",
        details: err instanceof Error ? err.message : String(err)
      });
    }
  });

  // Delete a build version
  app.delete("/api/admin/builds/:buildId", async (req, res) => {
    try {
      const { buildId } = req.params;
      const targetDir = path.join(BASE_BUILDS_DIR, buildId);
      
      if (fs.existsSync(targetDir) && targetDir.startsWith(BASE_BUILDS_DIR)) {
        fs.rmSync(targetDir, { recursive: true, force: true });
        res.json({ success: true, message: `Build ${buildId} purged from storage.` });
      } else {
        res.status(404).json({ error: "Build directory not found" });
      }
    } catch (err) {
      console.error("Delete Error:", err);
      res.status(500).json({ error: "Failed to delete build directory" });
    }
  });

  // PayPal Webhook / Success verification
  app.post("/api/payments/verify", async (req, res) => {
    const { orderId, userId } = req.body;
    // In a real app, verify with PayPal API here
    // For this demo, we'll simulate success
    console.log(`Verifying payment for user ${userId}, order ${orderId}`);
    
    // Simulate updating user subscription in the DB would happen here if we used Admin SDK
    res.json({ success: true, message: "Subscription activated" });
  });

  // Admin Stats Proxy
  app.get("/api/admin/stats", async (req, res) => {
    // This would fetch aggregate data from Firestore using Admin SDK
    // For now, return mock data or instructions
    res.json({
      totalUsers: 150,
      activeUsers: 45,
      revenue: 500.00,
      growth: "12%"
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
