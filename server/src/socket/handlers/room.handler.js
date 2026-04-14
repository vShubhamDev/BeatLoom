/**
 * What: Socket handlers for room-related events (Join, Leave, Disconnect).
 * Why: To keep user connection/disconnection logic separate from playback control.
 */

import { logger } from "../../utils/logger.js";

// CHANGE: Using new state function that includes permissions
export const registerRoomHandlers = (io, socket, deps) => {
  const { roomService, rooms } = deps;

  const broadcastRoomUpdate = (leaveResult, socketId) => {
    if (leaveResult.wasDeleted) {
      logger.info(`[ROOM_DELETE] room=${leaveResult.roomId}`);
      io.to(leaveResult.roomId).emit("room_deleted", { roomId: leaveResult.roomId });
      return;
    }

    if (leaveResult.room) {
      // CHANGE: Use new function that includes permissions
      io.to(leaveResult.roomId).emit("sync_state", roomService.getRoomStateWithPermissions(leaveResult.room));
      logger.info(`[ROOM_STATE] room=${leaveResult.roomId} users=${leaveResult.room.users.length}`);
    }
  };

  socket.on("join_room", ({ roomId, participantId }, ack) => {
    try {
      const normalizedParticipantId = participantId ?? socket.id;
      
      // Store on socket for easy access
      socket.data.participantId = normalizedParticipantId;

      const room = roomService.joinRoom({ 
        socketId: socket.id, 
        participantId: normalizedParticipantId, 
        roomId,
        username: socket.data.username
      });
      
      socket.join(roomId);

      // CHANGE: Use getRoomStateWithPermissions to include permissions in sync_state
      // Antigravity: ONLY send full sync_state to the joining socket to avoid interrupting others
      socket.emit("sync_state", roomService.getRoomStateWithPermissions(room));

      // 🎯 CHANGE: Beatsync Late Joiner Solution
      // If room is playing, schedule a future play command specifically for this new user
      if (room.isPlaying && room.currentAudio) {
        const LATENCY_BUFFER_MS = 1500; // 1.5 seconds buffer for loading/sync
        const serverTimeToExecute = Date.now() + LATENCY_BUFFER_MS;
        
        // Calculate where the track will be at serverTimeToExecute
        const elapsedSinceStart = serverTimeToExecute - room.startTime;
        const futurePosition = room.currentPosition + elapsedSinceStart;

        logger.info(`[SYNC_LATE_JOINER] socket=${socket.id} room=${roomId} scheduledStartIn=${LATENCY_BUFFER_MS}ms futurePos=${futurePosition}ms`);
        
        // Find metadata for the current track
        const currentSource = room.audioSources.find(s => s.url === room.currentAudio);
        
        socket.emit("play", {
          currentAudio: room.currentAudio,
          position: futurePosition,
          startTime: serverTimeToExecute,
          isDownloading: currentSource?.isDownloading || false,
          isSyncCorrection: true // Hint for client to handle as sync
        });
      }

      // Notify others about the new user without resetting their playback
      socket.to(roomId).emit("user_joined", {
        participantId: normalizedParticipantId,
        socketId: socket.id,
        username: socket.data.username,
        isAdmin: room.hostId === normalizedParticipantId,
        users: room.users.map(u => ({ participantId: u.participantId, socketId: u.socketId, username: u.username, isAdmin: room.hostId === u.participantId }))
      });
      
      logger.info(`[JOIN] user=${socket.id} participantId=${normalizedParticipantId} room=${roomId}`);
      if (ack) ack({ success: true, roomId, participantId: normalizedParticipantId });

    } catch (error) {
      logger.error(`[JOIN_ERROR] ${error.message}`);
      if (ack) ack({ success: false, message: error.message });
    }
  });

  socket.on("leave_room", ({ roomId }, ack) => {
    const leaveResult = roomService.leaveRoom({ socketId: socket.id, participantId: socket.data.participantId });
    socket.leave(roomId);
    broadcastRoomUpdate(leaveResult, socket.id);
    if (ack) ack({ success: true });
  });

  // CHANGE: Handler for updating room permissions (host only)
  socket.on("update_permissions", ({ roomId, permissions }, ack) => {
    const room = rooms[roomId];
    if (!room) {
      if (ack) ack({ success: false, message: "Room not found" });
      return;
    }

    // Only host can update permissions
    if (room.hostId !== socket.data.participantId) {
      if (ack) ack({ success: false, message: "Only the host can update permissions" });
      return;
    }

    // CHANGE: Update permissions and broadcast to all clients
    const updatedPermissions = roomService.updatePermissions({ room, permissions });
    io.to(roomId).emit("permissions_updated", updatedPermissions);
    io.to(roomId).emit("sync_state", roomService.getRoomStateWithPermissions(room));

    logger.info(`[PERMISSIONS_UPDATED] room=${roomId} permissions=${JSON.stringify(updatedPermissions)}`);
    if (ack) ack({ success: true, permissions: updatedPermissions });
  });

  socket.on("disconnect", () => {
    const leaveResult = roomService.leaveRoom({ socketId: socket.id, participantId: socket.data.participantId });
    broadcastRoomUpdate(leaveResult, socket.id);
  });
};

// CHANGE: Extracted room state function for clean payload - now includes permissions
// Antigravity Sync: Calculates precise logical time for playing tracks
export const getRoomState = (room) => {
  let currentPosition = room.currentPosition;

  // If playing, interpolate the logical position based on time elapsed since startTime
  if (room.isPlaying && room.startTime) {
    const elapsed = Date.now() - room.startTime;
    currentPosition = room.currentPosition + elapsed;
  }

  return {
    roomId: room.roomId,
    users: room.users.map(u => ({ participantId: u.participantId, socketId: u.socketId, username: u.username, isAdmin: room.hostId === u.participantId })),
    hostId: room.hostId,
    currentAudio: room.currentAudio,
    isPlaying: room.isPlaying,
    startTime: room.startTime,
    currentPosition: currentPosition,
    audioSources: room.audioSources,
    permissions: room.permissions // CHANGE: Include permissions in state
  };
};
