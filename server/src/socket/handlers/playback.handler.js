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
  };

  // ── play (permission-based) ─────────────────────────────────────────────
  // CHANGE: Now checks playControl permission instead of just host
  socket.on("play", ({ roomId, currentAudio, position }, ack) => {
    const room = rooms[roomId];
    if (!room) {
      if (ack) ack({ success: false, message: "Room not found" });
      return;
    }

    // CHANGE: Check playControl permission - host always allowed
    if (!checkPermission(room, 'playControl')) {
      if (ack) ack({ success: false, message: "You don't have permission to play" });
      return;
    }

    // Cancel any in-flight pending play
    if (room.pendingPlay?.timeout) {
      clearTimeout(room.pendingPlay.timeout);
    }

    // Phase 1: Ask every client in the room to load the audio
    room.pendingPlay = {
      audioSource: currentAudio ?? room.currentAudio,
      position: position ?? 0,
      loadedClients: new Set(), // will be filled by "audio_source_loaded"
      timeout: null,
    };

    // Broadcast load request to all sockets in the room
    const currentSource = room.audioSources.find(s => s.url === room.pendingPlay.audioSource);
    io.to(roomId).emit("load_audio_source", {
      audioSource: room.pendingPlay.audioSource,
      isDownloading: currentSource?.isDownloading || false,
      position: room.pendingPlay.position,
    });

    // Phase 2: Safety timeout — play even if some clients don't respond
    room.pendingPlay.timeout = setTimeout(() => {
      const liveRoom = rooms[roomId];
      if (liveRoom?.pendingPlay) {
        const loaded = liveRoom.pendingPlay.loadedClients.size;
        const total = liveRoom.users.length;
        logger.warn(`[LOAD_TIMEOUT] room=${roomId} only ${loaded}/${total} clients ready — forcing play`);
        executePlay(liveRoom, roomId);
      }
    }, LOAD_WAIT_TIMEOUT_MS);

    logger.info(`[LOAD_START] room=${roomId} waiting for ${room.users.length} clients to load...`);
    if (ack) ack({ success: true, message: "Loading audio on all devices..." });
  });

  // ── audio_source_loaded (client signals it is ready) ────────────────────
  socket.on("audio_source_loaded", ({ roomId }) => {
    const room = rooms[roomId];
    if (!room || !room.pendingPlay) return;

    room.pendingPlay.loadedClients.add(socket.id);
    const loaded = room.pendingPlay.loadedClients.size;
    const total = room.users.length;

    logger.info(`[LOADED] room=${roomId} socket=${socket.id} (${loaded}/${total})`);

    // Phase 3: All clients ready → execute immediately
    if (loaded >= total) {
      logger.info(`[ALL_LOADED] room=${roomId} — starting synchronized playback`);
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

    // CHANGE: Everyone can pause - no permission check needed
    // hasPermission already returns true for pause action

    // Cancel any pending play
    if (room.pendingPlay?.timeout) {
      clearTimeout(room.pendingPlay.timeout);
      delete room.pendingPlay;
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
      // Re-issue play at new position (triggers all-devices-loaded flow)
      room.currentPosition = position;
      socket.emit("play", { roomId, currentAudio: room.currentAudio, position });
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

    // CHANGE: Check skipControl permission - host always allowed
    if (!checkPermission(room, 'skipControl')) {
      if (ack) ack({ success: false, message: "You don't have permission to skip" });
      return;
    }

    const currentIdx = room.audioSources.findIndex(s => s.url === room.currentAudio);
    const nextIdx = currentIdx + 1;

    if (nextIdx < room.audioSources.length) {
      const nextSource = room.audioSources[nextIdx];
      socket.emit("play", { roomId, currentAudio: nextSource.url, position: 0 });
    }

    if (ack) ack({ success: true });
  });

  // ── prev_track (permission-based) ─────────────────────────────────────
  // CHANGE: Now checks skipControl permission
  socket.on("prev_track", ({ roomId }, ack) => {
    const room = rooms[roomId];
    if (!room) return;

    // CHANGE: Check skipControl permission - host always allowed
    if (!checkPermission(room, 'skipControl')) {
      if (ack) ack({ success: false, message: "You don't have permission to skip" });
      return;
    }

    const currentIdx = room.audioSources.findIndex(s => s.url === room.currentAudio);
    const prevIdx = Math.max(0, currentIdx - 1);

    if (prevIdx >= 0 && room.audioSources[prevIdx]) {
      socket.emit("play", { roomId, currentAudio: room.audioSources[prevIdx].url, position: 0 });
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
