import express from 'express';
import { 
  createPlaylist, 
  getUserPlaylists, 
  getPlaylistById, 
  getPublicPlaylists,
  updatePlaylist, 
  deletePlaylist,
  addTrackToPlaylist,
  removeTrackFromPlaylist,
  addPlaylistToRoom
} from './controller.js';
import { protect } from '../../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createPlaylist);
router.get('/', protect, getUserPlaylists);
router.get('/public', getPublicPlaylists); // NEW: Public discovery
router.get('/:id', protect, getPlaylistById);
router.patch('/:id', protect, updatePlaylist);
router.delete('/:id', protect, deletePlaylist);
router.post('/:id/tracks', protect, addTrackToPlaylist);
router.delete('/:id/tracks/:trackId', protect, removeTrackFromPlaylist);
router.post('/:id/add_to_room', addPlaylistToRoom);

export default router;
