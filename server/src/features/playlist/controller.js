import Playlist from '../../models/Playlist.js';
import Track from '../../models/Track.js';
import { logger } from '../../utils/logger.js';
import { rooms } from '../room/state.js';
import { ensureRoom } from '../room/service.js';
import { getIo } from '../../socket/index.js';
import { getRoomState } from '../../socket/handlers/room.handler.js';

export const createPlaylist = async (req, res) => {
  try {
    const { name, description, tracks, isPublic } = req.body;
    const userId = req.user.id;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ success: false, message: "Playlist name is required" });
    }
    if (name.trim().length > 100) {
      return res.status(400).json({ success: false, message: "Playlist name cannot exceed 100 characters" });
    }
    if (description && description.length > 1000) {
      return res.status(400).json({ success: false, message: "Description cannot exceed 1000 characters" });
    }
    if (tracks && tracks.length > 1000) {
      return res.status(400).json({ success: false, message: "A playlist cannot contain more than 1000 tracks" });
    }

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
      description: description ? description.trim() : "",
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
    const playlists = await Playlist.find({ owner: userId }).populate('tracks.trackId');
    
    playlists.forEach(p => {
      if (p.tracks) {
        p.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
      }
    });

    res.status(200).json({ success: true, playlists });
  } catch (error) {
    logger.error(`[GET_USER_PLAYLISTS] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPublicPlaylists = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const playlists = await Playlist.find({ isPublic: true })
      .populate('tracks.trackId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    playlists.forEach(p => {
      if (p.tracks) {
        p.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
      }
    });

    const total = await Playlist.countDocuments({ isPublic: true });

    res.status(200).json({ 
      success: true, 
      playlists, 
      pagination: { total, page, limit, pages: Math.ceil(total / limit) } 
    });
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

    if (!playlist.isPublic && (!req.user || playlist.owner.toString() !== req.user.id)) {
      return res.status(403).json({ success: false, message: "Private playlist" });
    }

    if (playlist.tracks) {
      playlist.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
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
    if (name !== undefined) {
      const trimmedName = name.trim();
      if (trimmedName.length === 0 || trimmedName.length > 100) {
        return res.status(400).json({ success: false, message: "Invalid playlist name" });
      }
      const existing = await Playlist.findOne({ owner: userId, name: trimmedName, _id: { $ne: id } });
      if (existing) {
        return res.status(400).json({ success: false, message: "You already have another playlist with this name" });
      }
      updateData.name = trimmedName;
    }
    
    if (description !== undefined) {
      if (description.length > 1000) {
        return res.status(400).json({ success: false, message: "Description cannot exceed 1000 characters" });
      }
      updateData.description = description.trim();
    }
    
    if (isPublic !== undefined) updateData.isPublic = isPublic;

    const playlist = await Playlist.findOneAndUpdate(
      { _id: id, owner: userId },
      updateData,
      { new: true }
    ).populate('tracks.trackId');

    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found or unauthorized" });
    }

    if (playlist.tracks) {
      playlist.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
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
    const { trackId, trackIds } = req.body;
    const userId = req.user.id;

    const idsToAdd = trackIds || (trackId ? [trackId] : []);
    if (idsToAdd.length === 0) {
      return res.status(400).json({ success: false, message: "Track ID(s) required" });
    }

    const tracks = await Track.find({ _id: { $in: idsToAdd } });
    if (tracks.length === 0) {
      return res.status(404).json({ success: false, message: "Tracks not found" });
    }

    const playlist = await Playlist.findOne({ _id: id, owner: userId });
    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found" });
    }

    if (playlist.tracks.length + tracks.length > 1000) {
      return res.status(400).json({ success: false, message: "Cannot exceed 1000 tracks per playlist" });
    }

    let addedDuration = 0;
    let newThumbnail = playlist.thumbnail;
    let nextOrder = playlist.tracks.length > 0 ? Math.max(...playlist.tracks.map(t => t.order || 0)) + 1 : 0;
    
    const existingTrackIds = new Set(playlist.tracks.map(t => t.trackId.toString()));
    const newTracks = [];

    for (const track of tracks) {
      if (!existingTrackIds.has(track._id.toString())) {
        newTracks.push({
          trackId: track._id,
          order: nextOrder++,
          addedAt: new Date()
        });
        addedDuration += (track.duration || 0);
        if (!newThumbnail && track.thumbnail) {
          newThumbnail = track.thumbnail;
        }
      }
    }

    if (newTracks.length > 0) {
      await Playlist.updateOne(
        { _id: id, owner: userId },
        { 
          $push: { tracks: { $each: newTracks } },
          $inc: { totalDuration: addedDuration },
          $set: { thumbnail: newThumbnail }
        }
      );
    }

    const updated = await Playlist.findById(id).populate('tracks.trackId');
    if (updated && updated.tracks) {
      updated.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
    }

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

    const trackToRemove = playlist.tracks.find(t => t.trackId.toString() === trackId);
    if (!trackToRemove) {
      return res.status(404).json({ success: false, message: "Track not found in playlist" });
    }

    const trackData = await Track.findById(trackId);
    const durationToRemove = trackData?.duration || 0;

    playlist.tracks = playlist.tracks.filter(t => t.trackId.toString() !== trackId);
    
    playlist.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
    playlist.tracks.forEach((t, i) => {
      t.order = i;
    });

    playlist.totalDuration = Math.max(0, (playlist.totalDuration || 0) - durationToRemove);

    if (playlist.tracks.length === 0) {
      playlist.thumbnail = "";
    } else if (playlist.thumbnail && trackData && trackData.thumbnail === playlist.thumbnail) {
      const newThumbTrack = await Track.findById(playlist.tracks[0].trackId);
      playlist.thumbnail = newThumbTrack?.thumbnail || "";
    }

    await playlist.save();
    
    const updated = await Playlist.findById(id).populate('tracks.trackId');
    if (updated && updated.tracks) {
      updated.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
    }
    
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

export const reorderTracks = async (req, res) => {
  try {
    const { id } = req.params;
    const { trackOrders } = req.body; 
    const userId = req.user.id;

    if (!Array.isArray(trackOrders)) {
      return res.status(400).json({ success: false, message: "trackOrders must be an array" });
    }

    const playlist = await Playlist.findOne({ _id: id, owner: userId });
    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found or unauthorized" });
    }

    const orderMap = new Map();
    trackOrders.forEach(to => {
      if (to.trackId && typeof to.order === 'number') {
        orderMap.set(to.trackId.toString(), to.order);
      }
    });

    playlist.tracks.forEach(t => {
      const newOrder = orderMap.get(t.trackId.toString());
      if (newOrder !== undefined) {
        t.order = newOrder;
      }
    });

    playlist.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
    playlist.tracks.forEach((t, i) => {
      t.order = i;
    });

    await playlist.save();

    const updated = await Playlist.findById(id).populate('tracks.trackId');
    if (updated && updated.tracks) {
      updated.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
    }
    
    res.status(200).json({ success: true, playlist: updated });
  } catch (error) {
    logger.error(`[REORDER_TRACKS] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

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
    
    if (playlist.tracks) {
      playlist.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
    }

    let addedCount = 0;
    for (const pt of playlist.tracks) {
      if (pt.trackId) {
        const track = pt.trackId;
        
        // Fix: Defensively populate fields that might be missing from older tracks
        const audioSource = {
          title: track.title || 'Untitled',
          url: track.url,
          type: track.type || 'unknown',
          durationSeconds: track.duration || 0,
        };

        if (track.videoId) {
          audioSource.videoId = track.videoId;
        }
        
        if (track.cloudinaryId) {
          audioSource.cloudinaryId = track.cloudinaryId;
        }

        room.audioSources.push(audioSource);
        addedCount++;
      }
    }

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
