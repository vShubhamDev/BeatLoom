/**
 * What: Business logic for room management and playback states.
 * Why: To keep logic away from the socket transport layer, making it easy to test and maintain.
 */

import { rooms, socketToRoom } from "./state.js";
import { SYNC_CONSTANTS, ROOM_CONSTANTS } from "../../config/constants.js";
import { calculateCurrentPosition } from "../../utils/sync.utils.js";

// Helper to find the room a socket belongs to
export const getJoinedRoomId = (socketId) => socketToRoom.get(socketId);

// Beatsync Ref: Create a new room with starting state
export const ensureRoom = (roomId) => {
  if (!rooms[roomId]) {
    rooms[roomId] = {
      roomId,
      users: [],
      hostId: null,
      currentAudio: null,
      isPlaying: false,
      startTime: null,
      currentPosition: 0,
      audioSources: [], // Holds { title, url, type }
      clientStats: new Map(), // Record RTT feedback for dynamic buffer
      // CHANGE: Added playback permissions - all users can pause by default
      permissions: {
        playControl: 'admin',      // 'admin' | 'everyone'
        pauseControl: 'everyone', // Always everyone as per requirement
        seekControl: 'admin',     // 'admin' | 'everyone'
        skipControl: 'admin'      // 'admin' | 'everyone'
      },
      volume: 1.0, // Global volume state (0.0 to 1.0)
      isShuffle: false, // Global shuffle state
      isRepeat: false   // Global repeat state
    };
  }
  return rooms[roomId];
};

// Beatsync Ref: Host-only playback control logic
export const isHost = (socketParticipantId, room) => socketParticipantId === room.hostId;

// Beatsync Ref: Join room with capacity limit and host check
export const joinRoom = ({ socketId, participantId, roomId, username }) => {
  const room = ensureRoom(roomId);
  
  if (room.users.length >= ROOM_CONSTANTS.MAX_USERS) {
    throw new Error("Room capacity reached");
  }

  const existingUser = room.users.find(u => u.participantId === participantId);
  if (existingUser) {
    socketToRoom.delete(existingUser.socketId);
    existingUser.socketId = socketId;
    existingUser.username = username || existingUser.username || "User";
  } else {
    room.users.push({ participantId, socketId, username: username || "User" });
  }

  // Assign host if first user
  if (!room.hostId) room.hostId = participantId;

  socketToRoom.set(socketId, roomId);
  return room;
};

// Beatsync Ref: Room Cleanup and Host Re-election
export const leaveRoom = ({ socketId, participantId }) => {
  const roomId = getJoinedRoomId(socketId);
  if (!roomId || !rooms[roomId]) return { roomId: null };

  const room = rooms[roomId];
  const wasHost = room.hostId === participantId;
  
  room.users = room.users.filter(u => u.participantId !== participantId);
  socketToRoom.delete(socketId);

  if (room.users.length === 0) {
    // Identify uploaded local files to Cloudinary and B2
    const cloudinaryIds = room.audioSources
      .filter(source => source.type === "local" && source.cloudinaryId)
      .map(source => source.cloudinaryId);
      
    if (cloudinaryIds.length > 0) {
      console.log(`[Room ${roomId}] Scheduling cleanup for ${cloudinaryIds.length} Cloudinary audios in 30 minutes`);
      
      const localSources = room.audioSources.filter(source => source.type === "local" && source.cloudinaryId);

      // Schedule cleanup for 30 minutes later matching user request (30 min of 1 hr)
      setTimeout(async () => {
        try {
          const Track = (await import("../../models/Track.js")).default;
          const Playlist = (await import("../../models/Playlist.js")).default;

          if (localSources.length > 0) {
            const { v2: cloudinary } = await import("cloudinary");
            console.log(`[Room ${roomId}] Executing scheduled Cloudinary cleanup...`);
            
            for (const source of localSources) {
              const track = await Track.findOne({ url: source.url, roomId });
              let shouldDelete = true;
              
              if (track) {
                const inPlaylist = await Playlist.exists({ "tracks.trackId": track._id });
                if (inPlaylist) {
                  shouldDelete = false;
                  console.log(`[Room ${roomId}] Skipping cleanup for ${source.cloudinaryId} (Saved in Playlist)`);
                } else {
                  await Track.findByIdAndDelete(track._id);
                }
              }
              
              if (shouldDelete) {
                await cloudinary.uploader.destroy(source.cloudinaryId, { resource_type: "video" }).catch(() => {});
              }
            }
            console.log(`[Room ${roomId}] Completed Cloudinary cleanup.`);
          }
        } catch (err) {
          console.error(`[Room ${roomId}] Cleanup failed: ${err.message}`);
        }
      }, 30 * 60 * 1000); // 30 minutes delay
    }

    if (room.autoNextTimeout) {
      clearTimeout(room.autoNextTimeout);
    }
    delete rooms[roomId]; // Cleanup empty room
    return { roomId, wasDeleted: true };
  }

  // Beatsync Ref: Automatic host reelection
  if (wasHost) room.hostId = room.users[0].participantId;
  
  return { roomId, wasDeleted: false, nextHostId: room.hostId, room };
};

// Beatsync Ref: Dynamic buffer playback calculation
export const preparePlay = ({ room, currentAudio, position }) => {
  room.currentAudio = currentAudio ?? room.currentAudio;
  const startPos = position ?? room.currentPosition;
  
  // Calculate dynamic buffer
  let maxRTT = 0;
  room.clientStats.forEach(stats => {
    if (stats.rtt > maxRTT) maxRTT = stats.rtt;
  });

  const dynamicDelay = Math.max(SYNC_CONSTANTS.DEFAULT_BUFFER_MS, maxRTT + 200);
  const startTime = Date.now() + dynamicDelay;

  room.isPlaying = true;
  room.startTime = startTime;
  room.currentPosition = startPos;

  const currentSource = room.audioSources.find(s => s.url === room.currentAudio);
  const isDownloading = currentSource?.isDownloading || false;

  return {
    action: "play",
    currentAudio: room.currentAudio,
    isDownloading,
    position: startPos,
    startTime
  };
};

export const pause = ({ room }) => {
  // Use the same logic as getRoomStateWithPermissions for consistency
  const state = getRoomStateWithPermissions(room);
  room.currentPosition = state.currentPosition;
  room.isPlaying = false;
  room.startTime = null;

  return {
    action: "pause",
    currentAudio: room.currentAudio,
    currentPosition: room.currentPosition
  };
};

// CHANGE: Check if user has permission for a specific control action
export const hasPermission = (room, participantId, action) => {
  // Host always has full control
  if (room.hostId === participantId) return true;

  // CHANGE: Pause now follows permission settings as requested

  // Check specific permission for other actions
  const permission = room.permissions?.[action] || 'admin';
  return permission === 'everyone';
};


// CHANGE: Update room permissions (host only)
export const updatePermissions = ({ room, permissions }) => {
  // Ensure pauseControl is always 'everyone'
  room.permissions = {
    ...permissions
  };
  return room.permissions;
};

// CHANGE: Get room state including permissions
export const getRoomStateWithPermissions = (room) => {
  let currentPosition = room.currentPosition;

  // If playing, interpolate the logical position based on time elapsed since startTime
  if (room.isPlaying && room.startTime) {
    const now = Date.now();
    const elapsed = now - room.startTime;
    const interpolated = room.currentPosition + (elapsed > 0 ? elapsed : 0);
    
    // FIX: Cap the interpolated position to the track duration if known
    const currentSource = room.audioSources.find(s => s.url === room.currentAudio);
    const durationMs = (currentSource?.durationSeconds || 0) * 1000;
    
    if (durationMs > 0) {
      currentPosition = Math.min(interpolated, durationMs);
    } else {
      currentPosition = interpolated;
    }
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
    permissions: room.permissions, // CHANGE: Include permissions in state
    volume: room.volume ?? 1.0, // CHANGE: Include volume in state
    isShuffle: room.isShuffle ?? false,
    isRepeat: room.isRepeat ?? false
  };
};

