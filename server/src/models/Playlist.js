import mongoose from 'mongoose';

const playlistSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  tracks: [{
    trackId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Track',
      required: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
    // Fix: Added index to order for sorting optimization (Issue #13)
    order: {
      type: Number,
      default: 0,
      index: true,
    }
  }],
  thumbnail: {
    type: String,
    default: '',
  },
  totalDuration: {
    type: Number, // In seconds
    default: 0,
  },
  isPublic: {
    type: Boolean,
    default: false,
    index: true,
  }
}, {
  timestamps: true,
});

// ============================================================================
// INDEXES FOR QUERY OPTIMIZATION
// ============================================================================

// Prevent duplicate playlist names per user (business rule enforcement)
playlistSchema.index({ owner: 1, name: 1 }, { unique: true });

// Fast queries for public playlists sorted by creation date (home page discovery)
playlistSchema.index({ isPublic: 1, createdAt: -1 });

// Optimize track reordering operations - compound index for playlist + track lookups
playlistSchema.index({ "_id": 1, "tracks.trackId": 1 });

// Optimize ordered track retrieval (used when populating playlist tracks)
playlistSchema.index({ "_id": 1, "tracks.order": 1 });

const Playlist = mongoose.model('Playlist', playlistSchema);

export default Playlist;
