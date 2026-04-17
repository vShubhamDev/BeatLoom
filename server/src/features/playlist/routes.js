import express from 'express';
import { 
  createPlaylist, 
  getUserPlaylists, 
  getPlaylistById, 
  getPublicPlaylists,
  updatePlaylist, 
  deletePlaylist,
  addTrackToPlaylist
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

export default router;
