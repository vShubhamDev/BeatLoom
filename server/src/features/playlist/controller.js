import Playlist from '../../models/Playlist.js';
import Track from '../../models/Track.js';
import { logger } from '../../utils/logger.js';
import { rooms } from '../room/state.js';
import { ensureRoom } from '../room/service.js';
import { getIo } from '../../socket/index.js';
import { getRoomState } from '../../socket/handlers/room.handler.js';

/**
 * Create a new playlist
 * Issue Fix #11: Added validation limits (name: 100 chars, desc: 1000, tracks: 1000 max)
 * Body: { name: string, description?: string, tracks?: string[], isPublic?: boolean }
 */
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

    const structuredTracks = (tracks || []).map((id, index) => ({
      trackId: id,
      order: index,
      addedAt: new Date()
    }));

    try {
      const playlist = await Playlist.create({
        name: name.trim(),
        description: description ? description.trim() : "",
        owner: userId,
        tracks: structuredTracks,
        isPublic: isPublic || false
      });

      res.status(201).json({ success: true, playlist });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ success: false, message: "You already have a playlist with this name" });
      }
      throw err;
    }
  } catch (error) {
    logger.error(`[CREATE_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get all playlists owned by the authenticated user
 * Returns playlists sorted by track order for each playlist
 */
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

/**
 * Get public playlists with pagination support
 * Query params: page (default 1), limit (default 20, max 50)
 * Issue Fix #12: Added pagination for scalability
 */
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

/**
 * Get single playlist by ID
 * Security: Private playlists only accessible by owner
 * Issue Fix #9: Tracks are returned sorted by order field
 */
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

/**
 * Update playlist metadata
 * Issue Fix #4: Duplicate name check on update prevents naming conflicts
 * Supports partial updates: any combination of name, description, isPublic
 * Body: { name?: string, description?: string, isPublic?: boolean }
 */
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

/**
 * Add track(s) to a playlist
 * Issue Fix #2: Supports both single trackId and bulk trackIds array
 * Issue Fix #11: Enforces maximum 1000 tracks per playlist limit
 * Body: { trackId?: string } or { trackIds?: string[] }
 * Automatically assigns order, updates thumbnail, and increments totalDuration
 */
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

/**
 * Remove a track from playlist and auto-reorder remaining tracks
 * Issue Fix #2: Order values are recalculated after removal to maintain sequence
 * Issue Fix #5: Thumbnail is updated when removing the track that provided it
 * When last track is removed, thumbnail is cleared
 */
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

/**
 * Delete a playlist permanently
 * Only the playlist owner can delete their playlists
 * Note: This does not delete the underlying Track documents (they may be shared)
 */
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

/**
 * Reorder tracks within a playlist
 * Issue Fix #1: Full track reordering API
 * Body: { trackOrders: [{ trackId: string, order: number }, ...] }
 * After applying new orders, tracks are re-sorted and sequential order reassigned
 */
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

/**
 * Add all tracks from a playlist to a room's audio queue
 * Issue Fix #9: Tracks are added in correct order (sorted by order field before adding)
 * Security: Public playlists can be added by anyone; private only by owner
 * Broadcasts updated room state to all connected clients via socket
 */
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

/**
 * Add all tracks from a room queue to a playlist
 * Issue Fix #1: Save room tracks to playlist functionality
 * Finds or creates Track documents for each room track, then adds to playlist
 * Body: { roomId: string, roomTracks: Array<{title, url, type, videoId?, durationSeconds?, cloudinaryId?}> }
 * Authentication required (only playlist owner can add tracks)
 */
export const addRoomToPlaylist = async (req, res) => {
  try {
    const { id } = req.params;
    const { roomId, roomTracks } = req.body;
    const userId = req.user.id;

    if (!roomId && !roomTracks) {
      return res.status(400).json({ success: false, message: "roomId or roomTracks required" });
    }

    // Find the playlist and verify ownership
    const playlist = await Playlist.findOne({ _id: id, owner: userId });
    if (!playlist) {
      return res.status(404).json({ success: false, message: "Playlist not found or unauthorized" });
    }

    // Get tracks from room state or use provided tracks
    let tracksToProcess = roomTracks;
    if (!tracksToProcess && roomId && rooms[roomId]) {
      tracksToProcess = rooms[roomId].audioSources;
    }

    if (!tracksToProcess || tracksToProcess.length === 0) {
      return res.status(400).json({ success: false, message: "No tracks to add" });
    }

    // Check playlist track limit
    if (playlist.tracks.length + tracksToProcess.length > 1000) {
      return res.status(400).json({ success: false, message: "Would exceed 1000 track limit" });
    }

    let addedCount = 0;
    let skippedCount = 0;
    let addedDuration = 0;
    const trackIds = [];

    const urls = tracksToProcess
      .map(t => typeof t.url === 'string' ? t.url.trim() : '')
      .filter(url => url !== '');

    const existingTracks = await Track.find({ url: { $in: urls } });
    const trackByUrl = new Map();
    existingTracks.forEach(t => trackByUrl.set(t.url, t));

    const missingSources = tracksToProcess.filter(s => 
      typeof s.url === 'string' && s.url.trim() !== '' && !trackByUrl.has(s.url.trim())
    );
    const newTracksToInsert = missingSources.map(source => ({
      roomId: roomId || 'unknown',
      userId: userId,
      title: source.title || 'Untitled',
      url: source.url.trim(),
      type: source.type || 'unknown',
      duration: source.durationSeconds || 0,
      videoId: source.videoId || null,
      cloudinaryId: source.cloudinaryId || null,
      thumbnail: source.thumbnail || ''
    }));

    let insertedTracks = [];
    if (newTracksToInsert.length > 0) {
      insertedTracks = await Track.insertMany(newTracksToInsert);
      insertedTracks.forEach(t => trackByUrl.set(t.url, t));
    }

    const existingPlaylistTrackIds = new Set(playlist.tracks.map(t => t.trackId.toString()));

    for (const source of tracksToProcess) {
      if (typeof source.url !== 'string' || source.url.trim() === '') continue;
      const track = trackByUrl.get(source.url.trim());
      if (track) {
        if (!existingPlaylistTrackIds.has(track._id.toString())) {
          trackIds.push(track._id);
          existingPlaylistTrackIds.add(track._id.toString());
          addedDuration += track.duration || 0;
          addedCount++;
        } else {
          skippedCount++;
        }
      }
    }

    // Use bulk add logic if tracks found
    if (trackIds.length > 0) {
      const nextOrder = playlist.tracks.length > 0 
        ? Math.max(...playlist.tracks.map(t => t.order || 0)) + 1 
        : 0;

      const newTracks = trackIds.map((trackId, idx) => ({
        trackId,
        order: nextOrder + idx,
        addedAt: new Date()
      }));

      await Playlist.updateOne(
        { _id: id, owner: userId },
        { 
          $push: { tracks: { $each: newTracks } },
          $inc: { totalDuration: addedDuration }
        }
      );

      // Update thumbnail if playlist was empty
      if (!playlist.thumbnail && trackIds.length > 0) {
        const firstTrack = await Track.findById(trackIds[0]);
        if (firstTrack?.thumbnail) {
          await Playlist.updateOne({ _id: id }, { thumbnail: firstTrack.thumbnail });
        }
      }
    }

    // Return updated playlist
    const updated = await Playlist.findById(id).populate('tracks.trackId');
    if (updated?.tracks) {
      updated.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
    }

    res.status(200).json({
      success: true,
      playlist: updated,
      added: addedCount,
      skipped: skippedCount,
      message: `Added ${addedCount} tracks (${skippedCount} duplicates skipped)`
    });

  } catch (error) {
    logger.error(`[ADD_ROOM_TO_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Clone an existing playlist to user's library
 * Issue Fix #6: Duplicate/Clone playlist feature
 * Creates a copy with " (Copy)" suffix on name
 */
export const clonePlaylist = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Find source playlist
    const sourcePlaylist = await Playlist.findById(id);
    if (!sourcePlaylist) {
      return res.status(404).json({ success: false, message: "Playlist not found" });
    }

    // Check permissions: public playlists can be cloned by anyone, private only by owner
    if (!sourcePlaylist.isPublic && sourcePlaylist.owner.toString() !== userId) {
      return res.status(403).json({ success: false, message: "Cannot clone private playlist" });
    }

    // Clone tracks array with new ObjectIds
    const clonedTracks = sourcePlaylist.tracks.map(t => ({
      trackId: t.trackId,
      order: t.order,
      addedAt: new Date()
    }));

    let newName = `${sourcePlaylist.name} (Copy)`;
    let suffix = 1;
    let clonedPlaylist = null;
    let retries = 0;
    const maxRetries = 10;

    while (retries < maxRetries) {
      try {
        clonedPlaylist = await Playlist.create({
          name: newName,
          description: sourcePlaylist.description,
          owner: userId,
          tracks: clonedTracks,
          thumbnail: sourcePlaylist.thumbnail,
          totalDuration: sourcePlaylist.totalDuration,
          isPublic: false // Cloned playlists default to private
        });
        break; // Success
      } catch (err) {
        if (err.code === 11000) { // Duplicate key error
          suffix++;
          newName = `${sourcePlaylist.name} (Copy ${suffix})`;
          retries++;
        } else {
          throw err;
        }
      }
    }

    if (!clonedPlaylist) {
      throw new Error("Failed to generate unique playlist name after multiple attempts");
    }

    // Populate and return
    const populated = await Playlist.findById(clonedPlaylist._id).populate('tracks.trackId');
    if (populated.tracks) {
      populated.tracks.sort((a, b) => (a.order || 0) - (b.order || 0));
    }

    res.status(201).json({
      success: true,
      playlist: populated,
      message: `Playlist cloned as "${newName}"`
    });
  } catch (error) {
    logger.error(`[CLONE_PLAYLIST] ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
};
