import mongoose from 'mongoose';

const trackSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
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
  type: {
    type: String,
    enum: ['local', 'youtube', 'youtube-proxy', 'youtube-b2'],
    required: true,
  },
  addedAt: {
    type: Date,
    default: Date.now,
  }
});

const Track = mongoose.model('Track', trackSchema);

export default Track;
