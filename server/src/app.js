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
import authRoutes from "./features/user/routes.js";
import playlistRoutes from "./features/playlist/routes.js";
import { protect } from "./middleware/auth.js";
import Track from "./models/Track.js";
import Playlist from "./models/Playlist.js";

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
  // Confirmed cors:true + api:true from instances.invidious.io
  "inv.thepixora.com",
  // High-uptime instances (fetched fresh 2026-04-15)
  "inv.nadeko.net",
  "invidious.nerdvpn.de",
  "yt.chocolatemoo53.com",
  // Additional community instances often working for server-side proxying
  "invidious.privacyredirect.com",
  "invidious.incogniweb.net",
  "invidious.fdn.fr",
  "iv.datura.network",
  "invidious.private.coffee",
  "invidious.net",
  "vid.puffyan.us",
  "invidious.slipfox.xyz",
  "invidious.projectsegfau.lt",
  "yewtu.be",
  "invidious.sethforprivacy.com",
  "invidious.tiekoetter.com",
  "inv.bp.projectsegfau.lt",
  "invidious.osi.kr",
];
let lastInstanceFetch = 0;

const AUDIO_RESOLVE_TTL_MS = 10 * 60 * 1000;
const audioResolveCache = new Map();

const extractYouTubeVideoId = (url) => {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^"&?/\s]{11})/);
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
  const orderedInstances = [...new Set([...preferredInstances, ...instances])];

  for (const inst of orderedInstances.slice(0, 20)) {
    try {
      const vr = await fetch(`https://${inst}/api/v1/videos/${videoId}`);
      if (!vr.ok) {
        markInstanceFailure(inst);
        continue;
      }

      const vd = await vr.json();
      const format =
        vd.adaptiveFormats?.find((s) => s.type && s.type.includes("audio/mp4")) ||
        vd.adaptiveFormats?.find((s) => s.type && s.type.includes("audio/webm")) ||
        vd.formatStreams?.find((s) => !s.videoOnly);

      if (!format?.url) {
        markInstanceFailure(inst);
        continue;
      }

      const resolved = {
        instance: inst,
        format,
        streamUrl: `https://${inst}/latest_version?id=${videoId}&itag=${format.itag}&local=true`,
        fallbackUrl: format.url,
      };

      markInstanceSuccess(inst);
      setCachedResolvedAudio(videoId, resolved);
      return resolved;
    } catch (e) {
      markInstanceFailure(inst);
      logger.warn(`[INVIDIOUS_RESOLVE] ${inst} failed: ${e.message}`);
    }
  }

  throw new Error("All Invidious instances failed to resolve audio stream");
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
      videoId: v.videoId,
      title: v.title,
      thumbnail: v.thumbnail,
      duration: v.timestamp,
      durationSeconds: v.seconds,
      author: v.author?.name || "Unknown",
      url: v.url
    }));
    res.json(videos);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search YouTube' });
  }
});

// ─── Auth Routes ──────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/playlists", playlistRoutes);

// ─── Track Routes ─────────────────────────────────────────────────────────
// Find or create a track (used when adding individual tracks to playlists)
app.post("/api/tracks/find-or-create", protect, async (req, res) => {
  try {
    const { title, url, type, duration, videoId, thumbnail } = req.body;
    
    if (!title || !url) {
      return res.status(400).json({ success: false, message: "Title and URL required" });
    }

    // Atomic find-or-create using upsert
    const track = await Track.findOneAndUpdate(
      { url },
      { 
        $setOnInsert: { 
          roomId: 'playlist-add',
          userId: req.user.id,
          title: title.trim(),
          url,
          type: type || 'youtube-proxy',
          duration: duration || 0,
          videoId: videoId || null,
          thumbnail: thumbnail || ''
        } 
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ success: true, track });
  } catch (error) {
    logger.error(`[TRACK_FIND_OR_CREATE] ${error.message}`);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});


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
// Middleware to optionally attach user to request without blocking
const optionalAuth = async (req, res, next) => {
  let token = null;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (token) {
    try {
      const jwt = (await import('jsonwebtoken')).default;
      const User = (await import('./models/User.js')).default;
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'beatloom_access_secret_123');
      req.user = await User.findById(decoded.id);
    } catch (_err) {
      // Ignore error for optional auth
    }
  }
  next();
};

app.post("/upload", optionalAuth, upload.array("audio", 100), async (req, res) => {
  const { roomId, playlistName, playlistId, isPublic: isPublicRaw } = req.body;
  const isPublic = isPublicRaw === "true" || isPublicRaw === true;
  const userId = req.user?._id;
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
    const trackDocs = uploadedFiles.map((f) => ({
      roomId,
      userId,
      title: f.title,
      url: f.publicUrl,
      type: f.type,
      // Fix: Added cloudinaryId, thumbnail, and duration to Track doc
      cloudinaryId: f.cloudinaryId,
      thumbnail: f.thumbnail || '',
      duration: f.duration || 0,
    }));
    
    const savedTracks = await Track.insertMany(trackDocs);

    // If playlistId or playlistName is provided and user is logged in, create/update playlist
    if ((playlistId || playlistName) && userId) {
      // Find existing playlist or create new one
      let playlist;
      if (playlistId) {
        playlist = await Playlist.findById(playlistId);
        if (playlist && playlist.owner.toString() !== userId.toString()) {
          playlist = null; // Don't allow adding to someone else's playlist this way
        }
      } else {
        playlist = await Playlist.findOne({ owner: userId, name: playlistName.trim() });
      }
      
      if (!playlist && playlistName) {
        playlist = new Playlist({
          name: playlistName.trim(),
          owner: userId,
          tracks: [],
          isPublic: isPublic
        });
      }

      if (playlist) {
        for (const track of savedTracks) {
          // Only add if not already in playlist
          if (!playlist.tracks.some(t => t.trackId.toString() === track._id.toString())) {
            playlist.tracks.push({
              trackId: track._id,
              order: playlist.tracks.length,
              addedAt: new Date()
            });
            playlist.totalDuration = (playlist.totalDuration || 0) + (track.duration || 0);
            
            // Use first song's thumbnail for playlist if not set
            if (!playlist.thumbnail && track.thumbnail) {
              playlist.thumbnail = track.thumbnail;
            }
          }
        }

        await playlist.save();
        logger.info(`[AUTO_PLAYLIST] Updated/Created playlist "${playlist.name}" for user ${userId}`);
      }
    }
  } catch (error) {
    logger.warn(`Track/Playlist DB save failed: ${error.message}`);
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
      // Fix: Added videoId and duration when creating YouTube track
      await Track.create({ 
        roomId, 
        title, 
        url: youtubeWatchUrl, 
        type: "youtube-proxy",
        videoId: videoId,
        duration: durationSeconds 
      });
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
