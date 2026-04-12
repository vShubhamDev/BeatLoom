/**
 * Music API Service
 * Handles API calls for YouTube search
 */

import axios from 'axios';
import { getApiUrl } from '../lib/config';

const API_BASE = getApiUrl();

/**
 * Search tracks on YouTube
 * @param {string} query - Search term
 * @returns {Promise<Array>} Search results
 */
export async function searchTracks(query) {
  try {
    const response = await axios.get(`${API_BASE}/youtube/search`, {
      params: { q: query }
    });

    if (response.data.success) {
      return response.data.videos.map(video => ({
        id: video.url,
        title: video.title,
        artist: video.author,
        duration: video.durationSeconds,
        thumbnail: video.thumbnail,
        audioUrl: video.url,
        type: 'youtube'
      }));
    }
    return [];
  } catch (error) {
    console.error('[Music API] YouTube Search failed:', error.message);
    return [];
  }
}

export default {
  searchTracks
};
