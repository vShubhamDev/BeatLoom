/**
 * What: Main entry point for Socket.IO setup and event registration.
 * Why: To maintain clean organization by separating handler registration from initialization.
 */

import { Server } from "socket.io";
import { logger } from "../utils/logger.js";
import { registerRoomHandlers, getRoomState } from "./handlers/room.handler.js";
import { registerPlaybackHandlers } from "./handlers/playback.handler.js";
import { registerChatHandlers } from "./handlers/chat.handler.js";
import { registerSyncHandlers, startSyncLoop } from "./handlers/sync.handler.js";
import * as roomService from "../features/room/service.js";
import { rooms } from "../features/room/state.js";
import jwt from 'jsonwebtoken';
import cookie from 'cookie';

const JWT_SECRET = process.env.JWT_SECRET || 'beatloom_access_secret_123';

// Additional dependencies for modular dependency injection
const handlerDeps = {
  rooms,
  roomService: {
    ...roomService,
    getRoomState, // Include from room.handler
  }
};

let ioInstance;

export const getIo = () => ioInstance;

const isDev = process.env.NODE_ENV !== "production";

export const initializeSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        const allowed = [
          process.env.CLIENT_URL,
          process.env.CLIENT_URLS,
          "https://beatloom.vercel.app", // Common fallback
        ]
          .filter(Boolean)
          .flatMap((v) => v.split(","))
          .map((v) => v.trim().replace(/\/$/, ""))
          .filter(Boolean);

        // Allow if no origin (non-browser), if in allowed list, or if local for testing
        if (!origin || allowed.includes(origin) || origin.includes("localhost") || origin.includes("127.0.0.1") || allowed.length === 0) {
          callback(null, true);
        } else {
          logger.warn(`[SOCKET_CORS_BLOCKED] Origin=${origin} not in ${JSON.stringify(allowed)}`);
          callback(new Error("Not allowed by Socket.IO CORS"));
        }
      },
      methods: ["GET", "POST", "OPTIONS"],
      credentials: true,
    },
  });

  ioInstance = io;

  // Middleware for Socket.IO Auth
  io.use((socket, next) => {
    // In dev mode: always allow, use token if present else fall back to query identity
    if (isDev) {
      let token = null;
      if (socket.handshake.auth?.token) {
        token = socket.handshake.auth.token;
      } else if (socket.handshake.headers.cookie) {
        const cookies = cookie.parse(socket.handshake.headers.cookie);
        token = cookies.accessToken;
      }

      if (token) {
        try {
          const decoded = jwt.verify(token, JWT_SECRET);
          socket.data.participantId = decoded.id;
          socket.data.username = decoded.fullName || decoded.name || socket.handshake.query.username || "User";
          return next();
        } catch (e) {
          logger.debug(`[SOCKET_AUTH_WARN] Dev token verification failed: ${e.message}`);
          // Fall through to guest identity
        }
      }

      // No token or invalid token in dev — use query params
      logger.warn(`[SOCKET_AUTH_WARN] No valid token in dev, using query identity`);
      socket.data.username = socket.handshake.query.username || "Guest";
      socket.data.participantId = socket.handshake.query.clientId || "guest-" + Math.random().toString(36).substring(7);
      return next();
    }

    // Production: strict auth required
    try {
      let token = null;
      if (socket.handshake.auth?.token) {
        token = socket.handshake.auth.token;
      } else if (socket.handshake.headers.cookie) {
        const cookies = cookie.parse(socket.handshake.headers.cookie);
        token = cookies.accessToken;
      }

      if (!token) {
        return next(new Error("Authentication error: No token provided"));
      }

      const decoded = jwt.verify(token, JWT_SECRET);
      socket.data.participantId = decoded.id;
      socket.data.username = decoded.fullName || decoded.name || socket.handshake.query.username || "User";
      next();
    } catch (err) {
      logger.error(`[SOCKET_AUTH_ERROR] ${err.message}`, err);
      next(new Error("Authentication error: Invalid token"));
    }
  });

  // Background sync loop (BeatLoom pattern)
  startSyncLoop(io, handlerDeps);

  io.on("connection", (socket) => {
    logger.info(`[CONNECT] socketId=${socket.id} userId=${socket.data?.participantId} origin=${socket.handshake.headers.origin || "same-origin"}`);

    // Register modular handlers
    registerRoomHandlers(io, socket, handlerDeps);
    registerPlaybackHandlers(io, socket, handlerDeps);
    registerChatHandlers(io, socket, handlerDeps);
    registerSyncHandlers(io, socket, handlerDeps);

    socket.on("disconnect", () => {
      logger.info(`[DISCONNECT] socketId=${socket.id}`);
    });
  });

  return io;
};
