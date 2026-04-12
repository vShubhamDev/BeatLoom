/**
 * What: Socket handlers for real-time chat and system notifications.
 * Why: To allow participants to interact socially and stay informed about room events.
 */

import { logger } from "../../utils/logger.js";

export const registerChatHandlers = (io, socket, deps) => {
  const { rooms } = deps;

  // ── send_message: participant sends a chat message ──────────────────────
  socket.on("send_message", ({ roomId, message }) => {
    if (!message || !message.trim()) return;
    
    const room = rooms[roomId];
    if (!room) return;

    // Find the current user in the room to get their profile name
    const userInRoom = room.users.find(u => u.socketId === socket.id);
    const senderName = socket.data.username || (userInRoom ? userInRoom.participantId : "Guest");
    const isAdmin = room.hostId === socket.data.participantId;

    const chatPayload = {
      id: "msg-" + Date.now() + Math.random().toString(36).substring(7),
      clientId: socket.data.participantId,
      username: senderName,
      message: message.trim(),
      timestamp: Date.now(),
      isAdmin: isAdmin
    };

    io.to(roomId).emit("new_message", chatPayload);
    logger.info(`[CHAT] room=${roomId} user=${senderName} msg=${message.substring(0, 20)}`);
  });

  // ── send_reaction: participant sends a floating emoji reaction ───────────
  socket.on("send_reaction", ({ roomId, emoji }) => {
    const room = rooms[roomId];
    if (!room) return;

    // Find the current user to attach their name to the reaction
    const userInRoom = room.users.find(u => u.socketId === socket.id);
    const senderName = socket.data.username || (userInRoom ? userInRoom.username : "Guest");

    io.to(roomId).emit("new_reaction", { emoji, username: senderName });
    logger.info(`[REACTION] room=${roomId} user=${senderName} emoji=${emoji}`);
  });
};
