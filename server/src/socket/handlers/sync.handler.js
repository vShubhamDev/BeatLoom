/**
 * What: Socket handlers for NTP (Network Time Protocol) and playback status reporting.
 * Why: To keep real-time synchronization separate from control UI logic.
 */

import { logger } from "../../utils/logger.js";
import { epochNow } from "../../utils/sync.utils.js";

export const registerSyncHandlers = (io, socket, deps) => {
  const { rooms, roomService } = deps;

  // Beatsync Ref: Precise NTP synchronization probe
  socket.on("sync_request", ({ clientTime }) => {
    const serverTime = epochNow();
    
    // Beatsync Ref: Dual format tracking
    socket.emit("sync_response", { serverTime, clientTime });
    
    // Advanced NTP support
    socket.emit("ntp_response", { t0: clientTime, t1: serverTime, t2: serverTime });
  });

  socket.on("ntp_request", ({ roomId, t0, rtt, probeGroupId, probeGroupIndex, clientRTT }) => {
    const t1 = epochNow();
    
    // Beatsync Ref: Track individual RTT per client for dynamic buffering
    const effectiveRTT = rtt || clientRTT;
    if (roomId && effectiveRTT) {
      const room = rooms[roomId];
      if (room) {
        if (!room.clientStats) room.clientStats = new Map();
        room.clientStats.set(socket.id, { rtt: effectiveRTT, lastSeen: t1 });
      }
    }

    socket.emit("ntp_response", { t0, t1, t2: epochNow(), probeGroupId, probeGroupIndex });
  });


  // Reporting loop from client
  socket.on("report_playback_status", ({ roomId, currentPosition }) => {
    const room = rooms[roomId];
    if (!room) return;

    // Beatsync Ref: Handle drift check and correction 
    // This is optional—normally server acts as master clock but provides sync info
    // For now we just log it or notify if large drift detected
  });
};

export const startSyncLoop = (io) => {
  // Beatsync Ref: Background loop to keep clients updated (optional)
  setInterval(() => {
    // rooms.forEach(room => ...)
  }, 5000);
};
