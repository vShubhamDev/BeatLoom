import mongoose from 'mongoose';

const trackSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  title: {
    type: String,
    required: true,
  },
  url: {
    type: String,
    required: true,
  },
  thumbnail: {
    type: String,
    default: '',
  },
  duration: {
    type: Number, // In seconds
    default: 0,
  },
  type: {
    type: String,
    enum: ['local', 'youtube', 'youtube-proxy'],
    required: true,
  },
  addedAt: {
    type: Date,
    default: Date.now,
  }
});

const Track = mongoose.model('Track', trackSchema);

export default Track;
