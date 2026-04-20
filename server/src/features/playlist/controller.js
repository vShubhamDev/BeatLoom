import Playlist from '../../models/Playlist.js';
import Track from '../../models/Track.js';
import { logger } from '../../utils/logger.js';

export const createPlaylist = async (req, res) => {
  try {
    const { name, description, tracks, isPublic } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ success: false, message: "Playlist name is required" });
    }

    // Check if user already has a playlist with this name
    const existing = await Playlist.findOne({ owner: userId, name: name.trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: "You already have a playlist with this name" });
    }

    const structuredTracks = (tracks || []).map((id, index) => ({
      trackId: id,
      order: index,
      addedAt: new Date()
    }));

    const playlist = await Playlist.create({
      name: name.trim(),
      description,
      owner: userId,
      tracks: structuredTracks,
      isPublic: isPublic || false
    });

    res.status(201).json({ success: true, playlist });
  } catch (error) {
    logger.error(`[CREATE_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getUserPlaylists = async (req, res) => {
  try {
    const userId = req.user.id;
    // Return all playlists for the owner (both public and private)
    const playlists = await Playlist.find({ owner: userId }).populate('tracks.trackId');
    res.status(200).json({ success: true, playlists });
  } catch (error) {
    logger.error(`[GET_USER_PLAYLISTS] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPublicPlaylists = async (req, res) => {
  try {
    const playlists = await Playlist.find({ isPublic: true })
      .populate('tracks.trackId')
      .sort({ createdAt: -1 })
      .limit(20);
    res.status(200).json({ success: true, playlists });
  } catch (error) {
    logger.error(`[GET_PUBLIC_PLAYLISTS] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPlaylistById = async (req, res) => {
  try {
    const { id } = req.params;
    const playlist = await Playlist.findById(id).populate('tracks.trackId');

    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found" });
    }

    // Security check: if private, only owner can see
    if (!playlist.isPublic && (!req.user || playlist.owner.toString() !== req.user.id)) {
      return res.status(403).json({ success: false, message: "Private playlist" });
    }

    res.status(200).json({ success: true, playlist });
  } catch (error) {
    logger.error(`[GET_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePlaylist = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, isPublic } = req.body;
    const userId = req.user.id;

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description;
    if (isPublic !== undefined) updateData.isPublic = isPublic;

    const playlist = await Playlist.findOneAndUpdate(
      { _id: id, owner: userId },
      updateData,
      { new: true }
    );

    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found or unauthorized" });
    }

    res.status(200).json({ success: true, playlist });
  } catch (error) {
    logger.error(`[UPDATE_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addTrackToPlaylist = async (req, res) => {
  try {
    const { id } = req.params;
    const { trackId } = req.body;
    const userId = req.user.id;

    const playlist = await Playlist.findOne({ _id: id, owner: userId });
    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found" });
    }

    // Check if track already exists in this playlist (optional based on product decision)
    const exists = playlist.tracks.some(t => t.trackId.toString() === trackId);
    if (exists) {
      return res.status(400).json({ success: false, message: "Track already in playlist" });
    }

    const track = await Track.findById(trackId);
    if (!track) {
      return res.status(404).json({ success: false, message: "Track not found" });
    }

    // Update metadata: duration, thumbnail, and order
    const nextOrder = playlist.tracks.length;
    playlist.tracks.push({ trackId, order: nextOrder });
    playlist.totalDuration = (playlist.totalDuration || 0) + (track.duration || 0);
    
    // Auto-thumbnail if empty
    if (!playlist.thumbnail && track.thumbnail) {
      playlist.thumbnail = track.thumbnail;
    }

    await playlist.save();
    const updated = await Playlist.findById(id).populate('tracks.trackId');

    res.status(200).json({ success: true, playlist: updated });
  } catch (error) {
    logger.error(`[ADD_TRACK_TO_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const removeTrackFromPlaylist = async (req, res) => {
  try {
    const { id, trackId } = req.params;
    const userId = req.user.id;

    const playlist = await Playlist.findOne({ _id: id, owner: userId });
    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found or unauthorized" });
    }

    // Find the track being removed to get its duration
    const trackToRemove = playlist.tracks.find(t => t.trackId.toString() === trackId);
    if (trackToRemove) {
      const trackData = await Track.findById(trackId);
      if (trackData) {
        playlist.totalDuration = Math.max(0, (playlist.totalDuration || 0) - (trackData.duration || 0));
      }
    }

    // Filter out the track
    playlist.tracks = playlist.tracks.filter(t => t.trackId.toString() !== trackId);
    
    await playlist.save();
    
    const updated = await Playlist.findById(id).populate('tracks.trackId');
    res.status(200).json({ success: true, playlist: updated });
  } catch (error) {
    logger.error(`[REMOVE_TRACK_FROM_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePlaylist = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const playlist = await Playlist.findOneAndDelete({ _id: id, owner: userId });

    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found or unauthorized" });
    }

    res.status(200).json({ success: true, message: "Playlist deleted successfully" });
  } catch (error) {
    logger.error(`[DELETE_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

import { rooms } from '../room/state.js';
import { ensureRoom } from '../room/service.js';
import { getIo } from '../../socket/index.js';
import { getRoomState } from '../../socket/handlers/room.handler.js';

export const addPlaylistToRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { roomId } = req.body;

    if (!roomId) {
      return res.status(400).json({ success: false, message: "roomId is required" });
    }

    const playlist = await Playlist.findById(id).populate('tracks.trackId');
    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found" });
    }

    const room = ensureRoom(roomId);
    
    let addedCount = 0;
    for (const pt of playlist.tracks) {
      if (pt.trackId) {
        const track = pt.trackId;
        room.audioSources.push({
          title: track.title,
          url: track.url,
          type: track.type,
          videoId: track.videoId,
          durationSeconds: track.duration,
          cloudinaryId: track.cloudinaryId
        });
        addedCount++;
      }
    }

    // Broadcast update
    const io = getIo();
    if (io && rooms[roomId]) {
      io.to(roomId).emit("sync_state", getRoomState(rooms[roomId]));
    }

    res.status(200).json({ success: true, message: `Added ${addedCount} tracks to room` });
  } catch (error) {
    logger.error(`[ADD_PLAYLIST_TO_ROOM] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};
