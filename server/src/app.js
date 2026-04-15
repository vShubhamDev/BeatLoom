/**
 * What: Main Express app setup (Middlewares, Static files, Routes).
 * Why: To separate the HTTP layer and API routes from the heavy socket logic.
 */

import dotenv from "dotenv";
dotenv.config();

import cors from "cors";
import express from "express";
import cookieParser from "cookie-parser";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import morgan from "morgan";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { Readable } from "stream";
import { logger } from "./utils/logger.js";
import { rooms } from "./features/room/state.js";
import { ensureRoom } from "./features/room/service.js";
import { getIo } from "./socket/index.js";
import { getRoomState } from "./socket/handlers/room.handler.js";
import ytSearch from "yt-search";
import Track from "./models/Track.js";
import authRoutes from "./features/user/routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const app = express();
const isDev = process.env.NODE_ENV !== "production";

// ─── CORS ──────────────────────────────────────────────────────────────────
// In dev: allow all origins so local + LAN devices work without any config.
// In prod: restrict to CLIENT_URL / CLIENT_URLS env vars.

const resolveAllowedOrigins = () => {
  if (isDev) return []; // empty = allow all (see isOriginAllowed)

  return [
    process.env.CLIENT_URL,
    process.env.CLIENT_URLS,
  ]
    .filter(Boolean)
    .flatMap((v) => v.split(","))
    .map((v) => v.trim().replace(/\/$/, ""))
    .filter(Boolean);
};

const allowedOrigins = resolveAllowedOrigins();

const isOriginAllowed = (origin) => {
  if (!origin) return true;                    // same-origin / non-browser
  if (isDev) return true;                      // local dev — allow everything
  if (allowedOrigins.length === 0) return true;
  if (allowedOrigins.includes("*")) return true;
  return allowedOrigins.includes(origin);
};

app.use(cors({
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  credentials: true,
}));

let globalInstancesList = [
  "inv.nadeko.net",
  "inv.thepixora.com",
  "invidious.nerdvpn.de",
  "invidious.privacyredirect.com",
  "invidious.fdn.fr",
  "iv.datura.network",
  "invidious.private.coffee",
  "invidious.net",
  "invidious.slipfox.xyz",
  "invidious.projectsegfau.lt",
  "yewtu.be",
  "invidious.sethforprivacy.com",
  "invidious.tiekoetter.com",
  "inv.bp.projectsegfau.lt",
  "invidious.osi.kr",
  "invidious.snopyta.org",
  "invidious.mutatux.org",
  "invidious.lunar.icu",
  "invidious.v0l.me",
  "invidious.esmailelbob.xyz",
  "invidious.flokinet.to",
  "invidious.tux.pizza",
  "invidious.dhusch.de",
  "iv.melmac.space",
  "inv.skm.duckdns.org",
  "iv.nixnet.services",
  "invidious.000.gg"
];
let lastInstanceFetch = 0;

const AUDIO_RESOLVE_TTL_MS = 10 * 60 * 1000;
const audioResolveCache = new Map();

const extractYouTubeVideoId = (url) => {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^"&?\/\s]{11})/);
  return match ? match[1] : null;
};

const getInvidiousInstances = async () => {
  if (Date.now() - lastInstanceFetch < 60 * 60 * 1000 && globalInstancesList.length > 0) {
    return globalInstancesList;
  }
  try {
    const r = await fetch("https://api.invidious.io/instances.json");
    if (!r.ok) return globalInstancesList;

    const d = await r.json();
    const liveInstances = d
      .filter((i) => i[1] && i[1].api && i[1].cors)
      .map((i) => i[0]);

    if (liveInstances.length > 0) {
      const currentSet = new Set(globalInstancesList);
      for (const inst of liveInstances) {
        if (!currentSet.has(inst)) globalInstancesList.push(inst);
      }
      lastInstanceFetch = Date.now();
    }
  } catch {
    // ignore fetch errors
  }
  return globalInstancesList;
};

const markInstanceSuccess = (inst) => {
  globalInstancesList = [inst, ...globalInstancesList.filter(i => i !== inst)];
};

const markInstanceFailure = (inst) => {
  globalInstancesList = [...globalInstancesList.filter(i => i !== inst), inst];
};

const getCachedResolvedAudio = (videoId) => {
  const cached = audioResolveCache.get(videoId);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    audioResolveCache.delete(videoId);
    return null;
  }
  return cached.value;
};

const setCachedResolvedAudio = (videoId, value) => {
  audioResolveCache.set(videoId, {
    value,
    expiresAt: Date.now() + AUDIO_RESOLVE_TTL_MS,
  });
};

const fetchWithTimeout = async (url, options = {}, timeout = 3500) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    ...options.headers
  };

  try {
    const response = await fetch(url, { 
      ...options, 
      headers,
      signal: controller.signal 
    });
    clearTimeout(id);
    return response;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
};

const PIPED_INSTANCES = [
  "pipedapi.kavin.rocks",
  "piped-api.lunar.icu",
  "pipedapi.rivo.rocks",
  "pipedapi.adminforge.de",
  "pipedapi.astreapp.ca",
  "api-piped.mha.fi"
];

const resolvePipedAudioStream = async (videoId) => {
  for (const inst of PIPED_INSTANCES) {
    try {
      logger.info(`[PIPED_TRY] instance=${inst} videoId=${videoId}`);
      const vr = await fetchWithTimeout(`https://${inst}/streams/${videoId}`, {}, 4000);
      if (!vr.ok) continue;

      const vd = await vr.json();
      const format = vd.audioStreams?.find(s => s.mimeType?.includes("audio/mp4")) || vd.audioStreams?.[0];
      
      if (format?.url) {
        logger.info(`[PIPED_RESOLVE_SUCCESS] instance=${inst}`);
        return {
          instance: inst,
          format: { ...format, itag: format.itag || 140 },
          streamUrl: format.url,
          fallbackUrl: format.url,
          isPiped: true
        };
      }
    } catch (e) {
      logger.warn(`[PIPED_FAIL] ${inst}: ${e.message}`);
    }
  }
  return null;
};

const attemptStreamFetch = async (resolved, reqHeaders) => {
  const headers = { "accept-encoding": "identity" };
  if (reqHeaders.range) headers.range = reqHeaders.range;

  let ar = await fetch(resolved.streamUrl, { headers });
  if (!ar.ok && ar.status !== 206) {
    logger.warn(`[AUDIO_PROXY_FALLBACK] ${resolved.instance} status=${ar.status}`);
    ar = await fetch(resolved.fallbackUrl, { headers });
  }

  if (ar.ok || ar.status === 206) {
    return ar;
  }

  return null;
};

const resolveInvidiousAudioStream = async (videoId, preferredInstances = []) => {
  const instances = await getInvidiousInstances();
  // Shuffle to avoid hitting the same dead instances first across all requests
  const shuffled = [...new Set([...preferredInstances, ...instances])].sort(() => Math.random() - 0.5);
  const maxToTry = 28;
  const batchSize = 4;
  
  const tryInstance = async (inst) => {
    try {
      const vr = await fetchWithTimeout(`https://${inst}/api/v1/videos/${videoId}`, {}, 3000);
      if (!vr.ok) {
        throw new Error(`Status ${vr.status}`);
      }

      const contentType = vr.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error(`Non-JSON content`);
      }

      const vd = await vr.json();
      const format =
        vd.adaptiveFormats?.find((s) => s.type && s.type.includes("audio/mp4")) ||
        vd.adaptiveFormats?.find((s) => s.type && s.type.includes("audio/webm")) ||
        vd.formatStreams?.find((s) => !s.videoOnly);

      if (!format?.url) {
        throw new Error(`No audio formats`);
      }

      const resolved = {
        instance: inst,
        format,
        streamUrl: `https://${inst}/latest_version?id=${videoId}&itag=${format.itag}&local=true`,
        fallbackUrl: format.url,
      };

      markInstanceSuccess(inst);
      logger.info(`[INVIDIOUS_RESOLVE_SUCCESS] videoId=${videoId} instance=${inst}`);
      return resolved;
    } catch (e) {
      markInstanceFailure(inst);
      throw e;
    }
  };

  const pool = shuffled.slice(0, maxToTry);
  for (let i = 0; i < pool.length; i += batchSize) {
    const batch = pool.slice(i, i + batchSize);
    logger.info(`[INVIDIOUS_TRY_BATCH] batch=${Math.floor(i/batchSize)} instances=${batch.join(', ')}`);
    try {
      // Try the whole batch in parallel, return the first one that resolves successfully within timeout
      const result = await Promise.any(batch.map(inst => tryInstance(inst)));
      setCachedResolvedAudio(videoId, result);
      return result;
    } catch (e) {
      // If all instances in the current batch fail, we continue to the next
    }
  }

  logger.warn(`[INVIDIOUS_TOTAL_FAIL] videoId=${videoId}. Attempting Piped fallback...`);
  const pipedResult = await resolvePipedAudioStream(videoId);
  if (pipedResult) {
    setCachedResolvedAudio(videoId, pipedResult);
    return pipedResult;
  }

  throw new Error("All Invidious and Piped instances failed to resolve audio stream");
};

app.use(cookieParser());
app.use(express.json());
app.use(morgan("dev"));

// ─── Trust Proxy - Rate limit error fix 
app.set('trust proxy', 1);

// ─── Cloudinary Config ───────────────────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─── Multer: Cloudinary uploads ────────────────────────────────────────────
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "beat_audio",
    resource_type: "auto",
  },
});

const upload = multer({ storage });

// ─── Static: serve uploaded files ──────────────────────────────────────────
app.use("/uploads", (req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Range");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
}, express.static(path.join(__dirname, "../uploads"), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith(".mp3") || filePath.endsWith(".wav") || filePath.endsWith(".m4a") || filePath.endsWith(".webm")) {
      res.setHeader("Content-Type", filePath.endsWith(".m4a") ? "audio/mp4" : "audio/mpeg");
      res.setHeader("Accept-Ranges", "bytes");
    }
  }
}));

app.use(express.static(path.join(__dirname, "..")));

// ─── Health ────────────────────────────────────────────────────────────────
app.get("/", (_req, res) => res.status(200).send("BeatLoom API running"));
app.get("/health", (_req, res) => res.status(200).json({ status: "ok", uptime: process.uptime() }));

app.get('/api/search', async (req, res) => {
  const query = req.query.q;
  if (!query) return res.status(400).json({ error: 'Search query is required' });

  try {
    const result = await ytSearch(query);
    const videos = result.videos.slice(0, 10).map(v => ({
      id: v.videoId,
      title: v.title,
      thumbnail: v.thumbnail,
      duration: v.timestamp,
      author: v.author.name
    }));
    res.json(videos);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search YouTube' });
  }
});

// ─── Auth Routes ──────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);


// ─── Helper: broadcast room update to all sockets in room ─────────────────
const broadcastUpdate = (roomId) => {
  const io = getIo();
  if (io && rooms[roomId]) {
    io.to(roomId).emit("sync_state", getRoomState(rooms[roomId]));
  }
};

// ──────────────────────────────────────────────────────────────────────────
// POST /upload  — local file upload
// ──────────────────────────────────────────────────────────────────────────
app.post("/upload", upload.array("audio", 100), async (req, res) => {
  const { roomId } = req.body;
  const files = Array.isArray(req.files) ? req.files : [];

  if (!files.length || !roomId) {
    return res.status(400).json({ success: false, message: "Missing file(s) or roomId" });
  }

  const room = ensureRoom(roomId);
  const uploadedFiles = files.map((file) => {
    const publicUrl = file.path;
    const title = file.originalname;
    const cloudinaryId = file.filename;
    room.audioSources.push({ title, url: publicUrl, type: "local", cloudinaryId });
    return { title, publicUrl, type: "local", cloudinaryId };
  });

  broadcastUpdate(roomId);

  try {
    await Track.insertMany(uploadedFiles.map((f) => ({
      roomId,
      title: f.title,
      url: f.publicUrl,
      type: f.type,
    })));
  } catch (error) {
    logger.warn(`Track DB save skipped: ${error.message}`);
  }

  res.status(200).json({
    success: true,
    publicUrl: uploadedFiles[0]?.publicUrl ?? null,
    files: uploadedFiles,
  });
});

// ──────────────────────────────────────────────────────────────────────────
// ─── POST /youtube/add  — add YouTube proxy-backed track to room/state ────────
// ──────────────────────────────────────────────────────────────────────────
app.post("/youtube/add", async (req, res) => {
  const { url, roomId, providedTitle, providedDuration, providedDurationStr } = req.body;
  if (!url || !roomId) {
    return res.status(400).json({ success: false, message: "Missing url or roomId" });
  }

  const videoId = extractYouTubeVideoId(url);
  if (!videoId) {
    return res.status(400).json({ success: false, message: "Invalid YouTube URL" });
  }

  const title = providedTitle || "YouTube Video";
  const durationSeconds = providedDuration || 0;
  const durationStr = providedDurationStr || "";

  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  logger.info(`[YOUTUBE_ADD] Processing YouTube source videoId=${videoId} room=${roomId}`);

  try {
    const room = ensureRoom(roomId);

    // Add proxy-backed YouTube track directly (no external storage dependency)
    room.audioSources.push({
      title,
      url: youtubeWatchUrl,
      videoId,
      type: "youtube-proxy",
      durationSeconds,
      durationStr,
      isDownloading: false,
    });
    broadcastUpdate(roomId);

    try {
      await Track.create({ roomId, title, url: youtubeWatchUrl, type: "youtube-proxy" });
    } catch (e) {
      logger.warn(`Track DB save skipped: ${e.message}`);
    }

    // Prewarm audio resolution cache so all clients can start with less resolve latency.
    resolveInvidiousAudioStream(videoId)
      .then((resolved) => {
        logger.info(`[AUDIO_PREWARM] videoId=${videoId} instance=${resolved.instance}`);
      })
      .catch((e) => {
        logger.warn(`[AUDIO_PREWARM_FAIL] videoId=${videoId} error=${e.message}`);
      });

    res.status(200).json({ success: true, title, url: youtubeWatchUrl, videoId, status: "ready" });

  } catch (error) {
    logger.error(`[YOUTUBE_ADD] ${error.message}`);
    // If headers haven't been sent yet
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
});

// ─── GET /youtube/search ──────────────────────────────────────────────────
app.get("/youtube/search", async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ success: false, message: "Query 'q' is required" });

  try {
    // We removed innertube, so we just use ytSearch natively which is very fast and reliable.

    const r = await ytSearch(q);
    const videos = r.videos.slice(0, 10).map(v => ({
      title: v.title,
      url: v.url,
      duration: v.timestamp,
      durationSeconds: v.seconds,
      thumbnail: v.thumbnail,
      author: v.author.name,
    }));
    res.status(200).json({ success: true, videos });
  } catch (error) {
    logger.error(`[YOUTUBE_SEARCH] ${error.message}`);
    res.status(500).json({ success: false, message: "Search failed", error: error.message });
  }
});

// ──────────────────────────────────────────────────────────────────────────
// GET /api/audio — stream YouTube via Invidious anti-block proxy loop
// ──────────────────────────────────────────────────────────────────────────
app.get('/api/audio', async (req, res) => {
  const videoUrl = req.query.url;

  if (!videoUrl || typeof videoUrl !== 'string') {
    return res.status(400).json({ error: 'Valid YouTube URL is required' });
  }

  const videoId = extractYouTubeVideoId(videoUrl);
  if (!videoId) {
    return res.status(400).json({ error: 'Invalid YouTube URL format' });
  }

  try {
    logger.info(`[AUDIO] Resolving stream for videoId=${videoId}`);

    const cached = getCachedResolvedAudio(videoId);
    if (cached) {
      try {
        const ar = await attemptStreamFetch(cached, req.headers);
        if (ar) {
          logger.info(`[AUDIO_CACHE_HIT] videoId=${videoId} instance=${cached.instance}`);

          let contentLen = ar.headers.get("content-length");
          const contentRange = ar.headers.get("content-range");
          if (contentRange) {
            const rangeMatch = contentRange.match(/bytes (\d+)-(\d+)\/(\d+|\*)/);
            if (rangeMatch) {
              contentLen = String(parseInt(rangeMatch[2], 10) - parseInt(rangeMatch[1], 10) + 1);
            }
          } else if (cached.format?.clen) {
            contentLen = cached.format.clen;
          }

          res.status(ar.status);
          if (ar.headers.has("content-type")) res.setHeader("content-type", ar.headers.get("content-type"));
          if (contentRange) res.setHeader("content-range", contentRange);
          res.setHeader("accept-ranges", "bytes");
          if (contentLen) res.setHeader("content-length", contentLen);

          const stream = Readable.fromWeb(ar.body);
          stream.pipe(res);
          req.on("close", () => {
            if (!stream.destroyed) stream.destroy();
          });

          return;
        }
      } catch (e) {
        logger.warn(`[AUDIO_CACHE_MISS] videoId=${videoId} reason=${e.message}`);
      }

      audioResolveCache.delete(videoId);
    }

    const preferred = cached?.instance ? [cached.instance] : [];
    const resolved = await resolveInvidiousAudioStream(videoId, preferred);

    for (const candidate of [resolved]) {
      try {
        const ar = await attemptStreamFetch(candidate, req.headers);
        if (!ar) continue;

        let contentLen = ar.headers.get("content-length");
        const contentRange = ar.headers.get("content-range");

        if (contentRange) {
          const rangeMatch = contentRange.match(/bytes (\d+)-(\d+)\/(\d+|\*)/);
          if (rangeMatch) {
            contentLen = String(parseInt(rangeMatch[2], 10) - parseInt(rangeMatch[1], 10) + 1);
          }
        } else if (candidate.format?.clen) {
          contentLen = candidate.format.clen;
        }

        res.status(ar.status);
        if (ar.headers.has("content-type")) res.setHeader("content-type", ar.headers.get("content-type"));
        if (contentRange) res.setHeader("content-range", contentRange);
        res.setHeader("accept-ranges", "bytes");
        if (contentLen) res.setHeader("content-length", contentLen);

        const stream = Readable.fromWeb(ar.body);
        stream.pipe(res);
        req.on("close", () => {
          if (!stream.destroyed) stream.destroy();
        });

        return;
      } catch (e) {
        logger.warn(`[AUDIO_INSTANCE_FAIL] ${candidate.instance}: ${e.message}`);
      }
    }

    throw new Error("All community APIs failed to return a playable proxy stream.");
  } catch (error) {
    logger.error(`❌ Server error fetching proxy stream: ${error.message}`);
    if (!res.headersSent) {
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  }
});
// ─── 404 & Error handlers ──────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  logger.error(`[ERROR] ${err.message || "Internal server error"}`);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

export default app;
