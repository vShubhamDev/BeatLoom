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
import axios from "axios";
import { uploadToB2 } from "./config/b2.js";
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

const FALLBACK_INVIDIOUS_INSTANCES = [
  "invidious.nerdvpn.de",
  "inv.nadeko.net",
  "yt.chocolatemoo53.com",
  "inv.thepixora.com",
  "invidious.jing.rocks",
  "invidious.nerdvpn.de",
];

const extractYouTubeVideoId = (url) => {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^"&?\/\s]{11})/);
  return match ? match[1] : null;
};

const getInvidiousInstances = async () => {
  try {
    const r = await fetch("https://api.invidious.io/instances.json");
    if (!r.ok) return FALLBACK_INVIDIOUS_INSTANCES;

    const d = await r.json();
    const liveInstances = d
      .filter((i) => i[1] && i[1].api && i[1].cors)
      .map((i) => i[0]);

    return liveInstances.length > 0 ? liveInstances : FALLBACK_INVIDIOUS_INSTANCES;
  } catch {
    return FALLBACK_INVIDIOUS_INSTANCES;
  }
};

const resolveInvidiousAudioStream = async (videoId) => {
  const instances = await getInvidiousInstances();

  for (const inst of instances.slice(0, 15)) {
    try {
      const vr = await fetch(`https://${inst}/api/v1/videos/${videoId}`);
      if (!vr.ok) continue;

      const vd = await vr.json();
      const format =
        vd.adaptiveFormats?.find((s) => s.type && s.type.includes("audio/mp4")) ||
        vd.adaptiveFormats?.find((s) => s.type && s.type.includes("audio/webm")) ||
        vd.formatStreams?.find((s) => !s.videoOnly);

      if (!format?.url) continue;

      return {
        instance: inst,
        format,
        streamUrl: `https://${inst}/latest_version?id=${videoId}&itag=${format.itag}&local=true`,
        fallbackUrl: format.url,
      };
    } catch (e) {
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
// ─── POST /youtube/add  — store YouTube track for native audio playback ───────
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

  // Use YouTube watch URL to download, then upload to B2 and save the record.
  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  logger.info(`[YOUTUBE_ADD] Processing YouTube source videoId=${videoId} room=${roomId}`);

  try {
    const room = ensureRoom(roomId);

    // Add temporary processing placeholder
    room.audioSources.push({
      title,
      url: youtubeWatchUrl,
      videoId,
      type: "youtube",
      durationSeconds,
      durationStr,
      isDownloading: true,
    });
    broadcastUpdate(roomId);

    // Provide initial response so client doesn't hang
    res.status(200).json({ success: true, title, url: youtubeWatchUrl, videoId, status: "processing" });

    // Download & upload to B2 asynchronously
    (async () => {
      try {
        const { streamUrl, fallbackUrl, format, instance } = await resolveInvidiousAudioStream(videoId);
        logger.info(`[YOUTUBE_B2] Using instance=${instance} for room=${roomId}`);

        let response;
        try {
          response = await axios({
            method: "GET",
            url: streamUrl,
            responseType: "stream",
            headers: { "accept-encoding": "identity" },
            timeout: 180000,
            maxRedirects: 5,
            validateStatus: () => true,
          });

          if (response.status < 200 || response.status >= 300) {
            throw new Error(`Proxy stream status ${response.status}`);
          }
        } catch (proxyErr) {
          logger.warn(`[YOUTUBE_B2_PROXY_FALLBACK] ${proxyErr.message}`);
          response = await axios({
            method: "GET",
            url: fallbackUrl,
            responseType: "stream",
            timeout: 180000,
            maxRedirects: 5,
          });
        }

        const audioStream = response.data;
        const headers = response.headers || {};

        const b2ObjectKey = `yt-audio-${roomId}-${videoId}-${Date.now()}.webm`;
        const contentType = headers["content-type"] || format?.type?.split(";")[0] || "audio/webm";

        const b2Url = await uploadToB2(b2ObjectKey, audioStream, contentType);

        // Update room track details
        const tIndex = room.audioSources.findIndex(t => t.videoId === videoId && t.isDownloading);
        if (tIndex !== -1) {
          room.audioSources[tIndex].url = b2Url;
          room.audioSources[tIndex].type = "youtube-b2";
          room.audioSources[tIndex].b2ObjectKey = b2ObjectKey;
          room.audioSources[tIndex].isDownloading = false;
          broadcastUpdate(roomId);
        }

        try {
          await Track.create({ roomId, title, url: b2Url, type: "youtube-b2" });
        } catch (e) {
          logger.warn(`Track DB save skipped: ${e.message}`);
        }

        logger.info(`[YOUTUBE_B2_SUCCESS] Uploaded to ${b2Url}`);
      } catch (err) {
        logger.error(`[YOUTUBE_B2_ERROR] Failed during background upload for ${videoId}: ${err.message}`);
        // Keep the track as proxy-backed YouTube source so playback still works
        // even when B2 credentials are invalid or upload fails.
        const tIndex = room.audioSources.findIndex(t => t.videoId === videoId && t.isDownloading);
        if (tIndex !== -1) {
          room.audioSources[tIndex].url = youtubeWatchUrl;
          room.audioSources[tIndex].type = "youtube-proxy";
          room.audioSources[tIndex].isDownloading = false;
          room.audioSources[tIndex].downloadFailed = true;
          broadcastUpdate(roomId);
        }

        try {
          await Track.create({ roomId, title, url: youtubeWatchUrl, type: "youtube-proxy" });
        } catch (e) {
          logger.warn(`Track DB fallback save skipped: ${e.message}`);
        }
      }
    })();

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

    const instances = await getInvidiousInstances();

    for (const inst of instances.slice(0, 15)) {
      try {
        const vr = await fetch(`https://${inst}/api/v1/videos/${videoId}`);
        if (!vr.ok) continue;

        const vd = await vr.json();
        const format =
          vd.adaptiveFormats?.find((s) => s.type && s.type.includes("audio/mp4")) ||
          vd.adaptiveFormats?.find((s) => s.type && s.type.includes("audio/webm")) ||
          vd.formatStreams?.find((s) => !s.videoOnly);

        if (!format?.url) continue;

        const streamUrl = `https://${inst}/latest_version?id=${videoId}&itag=${format.itag}&local=true`;
        const headers = { "accept-encoding": "identity" };
        if (req.headers.range) headers.range = req.headers.range;

        let ar = await fetch(streamUrl, { headers });
        if (!ar.ok && ar.status !== 206) {
          logger.warn(`[AUDIO_PROXY_FALLBACK] ${inst} status=${ar.status}`);
          ar = await fetch(format.url, { headers });
        }

        if (ar.ok || ar.status === 206) {
          let contentLen = ar.headers.get("content-length");
          const contentRange = ar.headers.get("content-range");

          if (contentRange) {
            const rangeMatch = contentRange.match(/bytes (\d+)-(\d+)\/(\d+|\*)/);
            if (rangeMatch) {
              contentLen = String(parseInt(rangeMatch[2], 10) - parseInt(rangeMatch[1], 10) + 1);
            }
          } else if (format.clen) {
            contentLen = format.clen;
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
        logger.warn(`[AUDIO_INSTANCE_FAIL] ${inst}: ${e.message}`);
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
