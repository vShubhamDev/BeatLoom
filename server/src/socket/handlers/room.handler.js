/**
 * What: Socket handlers for room-related events (Join, Leave, Disconnect).
 * Why: To keep user connection/disconnection logic separate from playback control.
 */

import { logger } from "../../utils/logger.js";

export const registerRoomHandlers = (io, socket, deps) => {
  const { roomService, rooms } = deps;

  const broadcastRoomUpdate = (leaveResult, socketId) => {
    if (leaveResult.wasDeleted) {
      logger.info(`[ROOM_DELETE] room=${leaveResult.roomId}`);
      io.to(leaveResult.roomId).emit("room_deleted", { roomId: leaveResult.roomId });
      return;
    }

    if (leaveResult.room) {
      io.to(leaveResult.roomId).emit("sync_state", roomService.getRoomState(leaveResult.room));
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
      
      // Antigravity: ONLY send full sync_state to the joining socket to avoid interrupting others
      socket.emit("sync_state", roomService.getRoomState(room));
      
      // Notify others about the new user without resetting their playback
      socket.to(roomId).emit("user_joined", { 
        participantId: normalizedParticipantId, 
        socketId: socket.id,
        username: socket.data.username,
        isAdmin: room.hostId === normalizedParticipantId,
        users: room.users.map(u => ({ participantId: u.participantId, socketId: u.socketId, username: u.username, isAdmin: room.hostId === u.participantId }))
      });
      
      logger.info(`[JOIN] user=${socket.id} room=${roomId}`);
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

  socket.on("disconnect", () => {
    const leaveResult = roomService.leaveRoom({ socketId: socket.id, participantId: socket.data.participantId });
    broadcastRoomUpdate(leaveResult, socket.id);
  });
};

// Extracted room state function for clean payload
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
    audioSources: room.audioSources
  };
};
