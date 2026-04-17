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
    order: {
      type: Number,
      default: 0,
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

// Ensure a user cannot have two playlists with the same name
playlistSchema.index({ owner: 1, name: 1 }, { unique: true });
// Index for public playlists on home page
playlistSchema.index({ isPublic: 1, createdAt: -1 });

const Playlist = mongoose.model('Playlist', playlistSchema);

export default Playlist;
