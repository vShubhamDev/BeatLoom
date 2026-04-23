/**
 * Playlist Routes
 * ============================================================================
 * All playlist management endpoints for BeatLoom
 * Issue Fixes: Bulk add (#2), Pagination (#12), Clone (#6), Comments throughout
 * ============================================================================
 */

import express from 'express';
import { 
  createPlaylist, 
  getUserPlaylists, 
  getPlaylistById, 
  getPublicPlaylists,
  updatePlaylist, 
  deletePlaylist,
  addTrackToPlaylist,      // Supports both single (trackId) and bulk (trackIds) adds
  removeTrackFromPlaylist,
  reorderTracks,           // PATCH /:id/reorder - Issue #1: Reordering API
  addPlaylistToRoom,       // POST /:id/add_to_room - Add playlist tracks to room
  addRoomToPlaylist,       // POST /:id/add_room - Issue #5: Save room tracks to playlist
  clonePlaylist            // POST /:id/clone - Issue #6: Duplicate playlist feature
} from './controller.js';
import { protect } from '../../middleware/auth.js';

const router = express.Router();

// ============================================================================
// Playlist CRUD Operations
// ============================================================================

// Create new playlist (empty or with initial tracks)
router.post('/', protect, createPlaylist);

// Get all playlists for authenticated user
router.get('/', protect, getUserPlaylists);

// Get public playlists with pagination (supports ?page=1&limit=20)
// Issue Fix #12: Added pagination for scalability
router.get('/public', getPublicPlaylists);

// Get single playlist by ID (checks ownership for private playlists)
router.get('/:id', protect, getPlaylistById);

// Update playlist metadata (name, description, isPublic)
router.patch('/:id', protect, updatePlaylist);

// Delete playlist and all associated track references
router.delete('/:id', protect, deletePlaylist);

// ============================================================================
// Track Management Within Playlists
// ============================================================================

// Add track(s) to playlist
// Supports: { trackId: "single-id" } or { trackIds: ["id1", "id2"] }
// Issue Fix #2: Bulk add tracks endpoint
router.post('/:id/tracks', protect, addTrackToPlaylist);

// Remove single track from playlist (reorders remaining tracks automatically)
router.delete('/:id/tracks/:trackId', protect, removeTrackFromPlaylist);

// Reorder tracks in playlist
// Body: { trackOrders: [{ trackId: "id", order: 0 }, ...] }
// Issue Fix #1: Track reordering API endpoint
router.patch('/:id/reorder', protect, reorderTracks);

// ============================================================================
// Playlist Actions
// ============================================================================

// Add all playlist tracks to room queue
router.post('/:id/add_to_room', protect, addPlaylistToRoom);

// Add room queue tracks to playlist (save room state to playlist)
// Issue Fix #1: Save room tracks to playlist feature
router.post('/:id/add_room', protect, addRoomToPlaylist);

// Clone/Duplicate a playlist to user's library
// Issue Fix #6: Clone playlist feature
router.post('/:id/clone', protect, clonePlaylist);

export default router;
