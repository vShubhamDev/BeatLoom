/**
 * What: Socket handlers for audio controls (Play, Pause, Resume, Seek).
 * Why: To keep logic on music playback control organized and centralized.
 *
 * All-Devices-Loaded Coordination:
 *  1. Host emits "play" → server emits "load_audio_source" to ALL in room
 *  2. Every client loads the audio, then emits "audio_source_loaded"
 *  3. Server collects ACKs. When ALL clients are ready (or 3s timeout), 
 *     server emits "play" with a precise future startTime to everyone
 *  4. Each client schedules playback at startTime using NTP-corrected clock
 */

import { logger } from "../../utils/logger.js";

// How long to wait for all clients to load before forcing play
const LOAD_WAIT_TIMEOUT_MS = 8000;

export const registerPlaybackHandlers = (io, socket, deps) => {
  const { roomService, rooms } = deps;

  // CHANGE: Helper to check if user has permission for an action
  const checkPermission = (room, action) => {
    return roomService.hasPermission(room, socket.data.participantId, action);
  };

  /**
   * Execute play: called once all clients have loaded (or timeout exceeded).
   * Calculates a precise future startTime so every client can sync-schedule.
   */
  const executePlay = (room, roomId) => {
    if (!room.pendingPlay) return;

    // Clear timeout guard
    if (room.pendingPlay.timeout) {
      clearTimeout(room.pendingPlay.timeout);
    }

    const playPayload = roomService.preparePlay({
      room,
      currentAudio: room.pendingPlay.audioSource,
      position: room.pendingPlay.position,
    });

    const totalClients = room.users.length;
    const loadedClients = room.pendingPlay.loadedClients.size;

    logger.info(
      `[EXECUTE_PLAY] room=${roomId} audio=${playPayload.currentAudio} ` +
      `start=${playPayload.startTime} loaded=${loadedClients}/${totalClients}`
    );

    delete room.pendingPlay;

    // Broadcast precise "play" command to ALL clients in room
    io.to(roomId).emit("play", { ...playPayload, roomId });

    // --- FIX: Auto-next logic on server side ---
    // Why: To ensure the room moves to the next song even if clients drift or fail to signal.
    const currentSource = room.audioSources.find(s => s.url === room.currentAudio);
    
    // Clear any existing auto-next timer
    if (room.autoNextTimeout) {
        clearTimeout(room.autoNextTimeout);
        delete room.autoNextTimeout;
    }

    // FIX: Use a default duration if missing so auto-next still has a chance to work (e.g., 5 mins)
    const durationSeconds = (currentSource && typeof currentSource.durationSeconds === 'number' && currentSource.durationSeconds > 0)
        ? currentSource.durationSeconds
        : 300; // 5 minute fallback

    const durationMs = durationSeconds * 1000;
    // startTime is in the future. We wait until that time + duration + small buffer.
    const remainingMs = durationMs - playPayload.position;
    const delayToNext = Math.max(0, (playPayload.startTime - Date.now()) + remainingMs + 1500); 

    logger.info(`[AUTO_NEXT_SCHEDULE] room=${roomId} delay=${delayToNext}ms duration=${durationSeconds}s`);

    const scheduledUrl = currentSource?.url || room.currentAudio;
    room.autoNextTimeout = setTimeout(() => {
        const r = rooms[roomId];
        // Only trigger if we are still in "playing" state and haven't manually changed the song
        if (r && r.isPlaying && r.currentAudio === scheduledUrl) {
            logger.info(`[AUTO_NEXT] Track ended automatically in room=${roomId}. Moving to next...`);
            triggerNextTrack(roomId);
        }
    }, delayToNext);
  };

  /**
   * Initiate play sequence: Phase 1 of synchronization.
   */
  const initiatePlay = (roomId, currentAudio, position = 0) => {
    const room = rooms[roomId];
    if (!room) return;

    // Cancel any in-flight pending play
    if (room.pendingPlay?.timeout) {
      clearTimeout(room.pendingPlay.timeout);
    }

    // Phase 1: Ask every client in the room to load the audio
    room.pendingPlay = {
      audioSource: currentAudio ?? room.currentAudio,
      position: position ?? 0,
      loadedClients: new Set(),
      timeout: null,
    };

    const currentSource = room.audioSources.find(s => s.url === room.pendingPlay.audioSource);
    io.to(roomId).emit("load_audio_source", {
      audioSource: room.pendingPlay.audioSource,
      isDownloading: currentSource?.isDownloading || false,
      position: room.pendingPlay.position,
    });

    // Phase 2: Safety timeout
    room.pendingPlay.timeout = setTimeout(() => {
      const liveRoom = rooms[roomId];
      if (liveRoom?.pendingPlay) {
        logger.warn(`[LOAD_TIMEOUT] room=${roomId} forcing play after timeout`);
        executePlay(liveRoom, roomId);
      }
    }, LOAD_WAIT_TIMEOUT_MS);
  };

  /**
   * Logic to determine and play the next track.
   */
  const triggerNextTrack = (roomId) => {
    const room = rooms[roomId];
    if (!room || room.audioSources.length === 0) return;

    const currentIdx = room.audioSources.findIndex(s => s.url === room.currentAudio);
    let nextIdx = -1;

    if (room.isShuffle && room.audioSources.length > 1) {
        // Random pick excluding current to feel like "shuffle"
        let attempts = 0;
        do {
            nextIdx = Math.floor(Math.random() * room.audioSources.length);
            attempts++;
        } while (nextIdx === currentIdx && attempts < 10);
    } else {
        nextIdx = currentIdx + 1;
        // If we hit the end, check if we should repeat the list
        if (nextIdx >= room.audioSources.length) {
            nextIdx = room.isRepeat ? 0 : -1;
        }
    }

    if (nextIdx >= 0 && nextIdx < room.audioSources.length) {
        const nextSource = room.audioSources[nextIdx];
        logger.info(`[NEXT_TRACK] room=${roomId} advancing to idx=${nextIdx} url=${nextSource.url}`);
        initiatePlay(roomId, nextSource.url, 0);
    } else {
        // No more tracks to play
        logger.info(`[NEXT_TRACK] room=${roomId} reached end of queue. Stopping.`);
        const payload = roomService.pause({ room });
        room.currentPosition = 0; // Reset to start of last track or keep at end
        io.to(roomId).emit("pause", { ...payload, roomId });
        
        // Clear auto-next timer if any
        if (room.autoNextTimeout) {
            clearTimeout(room.autoNextTimeout);
            delete room.autoNextTimeout;
        }

        // Sync final state to everyone
        io.to(roomId).emit("sync_state", roomService.getRoomStateWithPermissions(room));
    }
  };

  // ── play (permission-based) ─────────────────────────────────────────────
  socket.on("play", ({ roomId, currentAudio, position }, ack) => {
    const room = rooms[roomId];
    if (!room) {
      if (ack) ack({ success: false, message: "Room not found" });
      return;
    }

    if (!checkPermission(room, 'playControl')) {
      if (ack) ack({ success: false, message: "No permission" });
      return;
    }

    initiatePlay(roomId, currentAudio, position);
    if (ack) ack({ success: true });
  });

  // ── audio_source_loaded (client signals it is ready) ────────────────────
  socket.on("audio_source_loaded", ({ roomId }) => {
    const room = rooms[roomId];
    if (!room || !room.pendingPlay) return;

    room.pendingPlay.loadedClients.add(socket.id);
    const loaded = room.pendingPlay.loadedClients.size;
    const total = room.users.length;

    if (loaded >= total) {
      executePlay(room, roomId);
    }
  });

  // ── load_track (permission-based) ───────────────────────────────────────
  // CHANGE: Now checks playControl permission
  socket.on("load_track", ({ roomId, currentAudio }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    // CHANGE: Check playControl permission - host always allowed
    if (!checkPermission(room, 'playControl')) {
      if (ack) ack({ success: false, message: "You don't have permission to load tracks" });
      return;
    }

    // Cancel any in-flight pending play
    if (room.pendingPlay?.timeout) {
      clearTimeout(room.pendingPlay.timeout);
      delete room.pendingPlay;
    }

    room.currentAudio = currentAudio;
    room.isPlaying = false;
    room.currentPosition = 0;
    room.startTime = null;

    logger.info(`[LOAD_TRACK] room=${roomId} newTrack=${currentAudio}`);

    // CHANGE: Broadcast the updated state with permissions so clients know the current audio changed but playback is paused
    io.to(roomId).emit("sync_state", roomService.getRoomStateWithPermissions(room));

    if (ack) ack({ success: true });
  });

  // ── pause (everyone allowed) ──────────────────────────────────────────
  // CHANGE: Pause is allowed for everyone (requirement from user)
  // Host is always allowed via hasPermission function
  socket.on("pause", ({ roomId }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    // Clear any pending play
    if (room.pendingPlay?.timeout) {
      clearTimeout(room.pendingPlay.timeout);
      delete room.pendingPlay;
    }

    // --- FIX: Clear auto-next timer on pause ---
    if (room.autoNextTimeout) {
      clearTimeout(room.autoNextTimeout);
      delete room.autoNextTimeout;
    }

    const payload = roomService.pause({ room });
    io.to(roomId).emit("pause", { ...payload, roomId });

    logger.info(`[PAUSE] room=${roomId} position=${payload.currentPosition}`);
    if (ack) ack({ success: true });
  });

  // ── seek (permission-based) ────────────────────────────────────────────
  // CHANGE: Now checks seekControl permission
  socket.on("seek", ({ roomId, position }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    // CHANGE: Check seekControl permission - host always allowed
    if (!checkPermission(room, 'seekControl')) {
      if (ack) ack({ success: false, message: "You don't have permission to seek" });
      return;
    }

    if (room.isPlaying) {
      // FIX: Use initiatePlay to trigger room-wide synchronization flow
      // socket.emit only sends to the requester, which causes desync.
      logger.info(`[SEEK_PLAYING] room=${roomId} to position=${position}`);
      initiatePlay(roomId, room.currentAudio, position);
    } else {
      room.currentPosition = position;
      io.to(roomId).emit("seek", { roomId, position, isPlaying: false });
    }

    if (ack) ack({ success: true });
  });

  // ── next_track (permission-based) ─────────────────────────────────────
  // CHANGE: Now checks skipControl permission
  socket.on("next_track", ({ roomId }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    if (!checkPermission(room, 'skipControl')) {
      if (ack) ack({ success: false, message: "No permission" });
      return;
    }

    // Use triggerNextTrack instead of manualIdx to handle shuffle/repeat
    triggerNextTrack(roomId);

    if (ack) ack({ success: true });
  });

  // ── prev_track (permission-based) ─────────────────────────────────────
  // CHANGE: Now checks skipControl permission
  socket.on("prev_track", ({ roomId }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    if (!checkPermission(room, 'skipControl')) {
      if (ack) ack({ success: false, message: "No permission" });
      return;
    }

    const currentIdx = room.audioSources.findIndex(s => s.url === room.currentAudio);
    const prevIdx = Math.max(0, currentIdx - 1);

    if (prevIdx >= 0 && room.audioSources[prevIdx]) {
      const prevSource = room.audioSources[prevIdx];
      initiatePlay(roomId, prevSource.url, 0);
    }

    if (ack) ack({ success: true });
  });

  // ── update_volume (Synced global volume) ──────────────────────────────
  socket.on("update_volume", ({ roomId, volume }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    // CHANGE: Now respects playControl permission
    if (!checkPermission(room, 'playControl')) {
      if (ack) ack({ success: false, message: "You don't have permission to change room volume" });
      return;
    }

    // Update global volume state
    room.volume = Math.max(0, Math.min(1, volume));

    // Broadcast updated volume to ALL clients
    io.to(roomId).emit("volume_updated", { roomId, volume: room.volume });

    logger.info(`[VOLUME] room=${roomId} volume=${room.volume}`);
    if (ack) ack({ success: true, volume: room.volume });
  });

  // ── track_ended (any client signals track finished naturally) ─────────
  // No permission needed — this is a passive signal, server decides action
  socket.on("track_ended", ({ roomId, url }) => {
    const room = rooms[roomId];
    if (!room || !room.isPlaying) return;

    // FIX: Only process if the ended track is actually the current one
    // This prevents multiple clients triggering skip for the same track
    if (url && room.currentAudio !== url) return;

    // Only trigger if auto-next hasn't already fired
    if (room.autoNextTimeout) {
      clearTimeout(room.autoNextTimeout);
      delete room.autoNextTimeout;
    }

    logger.info(`[TRACK_ENDED] Client signal in room=${roomId}. Advancing...`);
    triggerNextTrack(roomId);
  });

  // ── toggle_shuffle (permission-based) ─────────────────────────────────
  socket.on("toggle_shuffle", ({ roomId }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    if (!checkPermission(room, 'playControl')) {
      if (ack) ack({ success: false, message: "No permission to shuffle" });
      return;
    }

    room.isShuffle = !room.isShuffle;
    io.to(roomId).emit("shuffle_updated", { roomId, isShuffle: room.isShuffle });
    
    logger.info(`[SHUFFLE] room=${roomId} state=${room.isShuffle}`);
    if (ack) ack({ success: true, isShuffle: room.isShuffle });
  });

  // ── toggle_repeat (permission-based) ──────────────────────────────────
  socket.on("toggle_repeat", ({ roomId }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    if (!checkPermission(room, 'playControl')) {
      if (ack) ack({ success: false, message: "No permission to toggle repeat" });
      return;
    }

    room.isRepeat = !room.isRepeat;
    io.to(roomId).emit("repeat_updated", { roomId, isRepeat: room.isRepeat });

    logger.info(`[REPEAT] room=${roomId} state=${room.isRepeat}`);
    if (ack) ack({ success: true, isRepeat: room.isRepeat });
  });
};
