/**
 * What: Central in-memory state store for rooms and socket-to-room mapping.
 * Why: To keep room and client connections in one place for easy access by different handlers.
 */

// Central store for all room data
// BeatLoom Ref: Using a Map or plain object to track room statuses and playback
export const rooms = {};

// Mapper to find roomId quickly using socketId
export const socketToRoom = new Map();
