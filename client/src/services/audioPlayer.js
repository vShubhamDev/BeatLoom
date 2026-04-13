/**
 * Audio Player Service
 * Uses Howler.js for audio playback
 * Sync-ready structure for external control
 */

import { Howl, Howler } from 'howler';

class AudioPlayer {
  constructor() {
    this.currentHowl = null;
    this.currentTrack = null;
    this.isPlaying = false;
    this.duration = 0;
    this.currentTime = 0;
    
    // Event callbacks
    this.onPlay = null;
    this.onPause = null;
    this.onEnd = null;
    this.onSeek = null;
    this.onLoad = null;
    this.onError = null;
    this.onProgress = null;
    
    // Progress tracking
    this.progressInterval = null;
    
    // Bind methods
    this.play = this.play.bind(this);
    this.pause = this.pause.bind(this);
    this.seek = this.seek.bind(this);
    this.stop = this.stop.bind(this);
    this.setVolume = this.setVolume.bind(this);
  }

  /**
   * Get proxy URL for CORS handling
   * @param {string} url - Original audio URL
   * @param {string} trackId - Track ID
   * @returns {string} Proxy URL or original URL
   */
  getProxyUrl(url, trackId) {
    // If URL is already from our API, use as-is
    if (url.includes(window.location.host) && url.includes('/api/')) {
      return url;
    }
    
    // For YouTube URLs, use the server's /api/audio proxy endpoint
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      return `${baseUrl}/api/audio?url=${encodeURIComponent(url)}`;
    }
    
    // For other external URLs, use the stream proxy
    if (!url.includes(window.location.host)) {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      return `${baseUrl}/api/stream/${encodeURIComponent(trackId || 'unknown')}?url=${encodeURIComponent(url)}`;
    }
    
    return url;
  }

  /**
   * Load and play a track
   * @param {Object} track - Track object with audioUrl
   * @param {number} startTime - Optional start time in seconds
   * @returns {Promise<boolean>} Success status
   */
  async play(track, startTime = 0) {
    try {
      // Stop current playback
      this.stop();
      
      if (!track?.audioUrl) {
        console.error('[AudioPlayer] No audio URL provided');
        return false;
      }

      this.currentTrack = track;
      
      // Use proxy URL to avoid CORS issues
      const audioUrl = this.getProxyUrl(track.audioUrl, track.id);
      console.log('[AudioPlayer] Loading:', audioUrl);
      
      return new Promise((resolve) => {
        console.log('[AudioPlayer] Creating Howl with src:', audioUrl);
        
        // Detect format from URL or use default
        let format = ['mp4', 'm4a', 'webm'];
        if (audioUrl.includes('.mp3')) format = ['mp3'];
        else if (audioUrl.includes('.ogg')) format = ['ogg'];
        else if (audioUrl.includes('.webm')) format = ['webm'];
        else if (audioUrl.includes('.m4a')) format = ['m4a'];
        
        console.log('[AudioPlayer] Using format:', format);
        
        this.currentHowl = new Howl({
          src: [audioUrl],
          html5: true, // Required for streaming - uses HTML5 Audio element
          format: format,
          volume: 1.0,
          preload: true,
          
          onload: () => {
            this.duration = this.currentHowl.duration();
            
            // Seek to start time if provided
            if (startTime > 0) {
              this.currentHowl.seek(startTime);
            }
            
            this.currentHowl.play();
            this.isPlaying = true;
            this.startProgressTracking();
            
            if (this.onLoad) this.onLoad(track);
            if (this.onPlay) this.onPlay(track, startTime);
            
            resolve(true);
          },
          
          onplay: () => {
            this.isPlaying = true;
          },
          
          onpause: () => {
            this.isPlaying = false;
            if (this.onPause) this.onPause(this.currentTrack);
          },
          
          onend: () => {
            this.isPlaying = false;
            this.stopProgressTracking();
            if (this.onEnd) this.onEnd(this.currentTrack);
          },
          
          onstop: () => {
            this.isPlaying = false;
            this.stopProgressTracking();
          },
          
          onseek: () => {
            this.currentTime = this.currentHowl.seek();
            if (this.onSeek) this.onSeek(this.currentTime);
          },
          
          onloaderror: (id, error) => {
            console.error('[AudioPlayer] Load error:', error, 'URL:', audioUrl, 'Format:', format);
            // Try with webm format as fallback
            console.log('[AudioPlayer] Retrying with webm format...');
            this.currentHowl.unload();
            this.currentHowl = new Howl({
              src: [audioUrl],
              html5: true,
              format: ['webm'],
              volume: 1.0,
              preload: true,
              onload: () => {
                this.duration = this.currentHowl.duration();
                if (startTime > 0) this.currentHowl.seek(startTime);
                this.currentHowl.play();
                this.isPlaying = true;
                this.startProgressTracking();
                if (this.onLoad) this.onLoad(track);
                if (this.onPlay) this.onPlay(track, startTime);
                resolve(true);
              },
              onloaderror: () => {
                console.error('[AudioPlayer] Webm fallback also failed');
                if (this.onError) this.onError('load', error);
                resolve(false);
              }
            });
          },
          
          onplayerror: (id, error) => {
            console.error('[AudioPlayer] Play error:', error);
            // Try to recover
            this.currentHowl.once('unlock', () => {
              this.currentHowl.play();
            });
            if (this.onError) this.onError('play', error);
            resolve(false);
          }
        });
      });
      
    } catch (error) {
      console.error('[AudioPlayer] Play failed:', error);
      if (this.onError) this.onError('general', error);
      return false;
    }
  }

  /**
   * Pause current playback
   */
  pause() {
    if (this.currentHowl && this.isPlaying) {
      this.currentHowl.pause();
      this.isPlaying = false;
      this.stopProgressTracking();
      if (this.onPause) this.onPause(this.currentTrack);
    }
  }

  /**
   * Resume playback
   */
  resume() {
    if (this.currentHowl && !this.isPlaying) {
      this.currentHowl.play();
      this.isPlaying = true;
      this.startProgressTracking();
      if (this.onPlay) this.onPlay(this.currentTrack, this.currentTime);
    }
  }

  /**
   * Toggle play/pause
   */
  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.resume();
    }
  }

  /**
   * Seek to a specific time
   * @param {number} time - Time in seconds
   */
  seek(time) {
    if (this.currentHowl) {
      // Ensure time is within bounds
      const clampedTime = Math.max(0, Math.min(time, this.duration));
      this.currentHowl.seek(clampedTime);
      this.currentTime = clampedTime;
      if (this.onSeek) this.onSeek(clampedTime);
    }
  }

  /**
   * Stop and unload current track
   */
  stop() {
    this.stopProgressTracking();
    
    if (this.currentHowl) {
      this.currentHowl.stop();
      this.currentHowl.unload();
      this.currentHowl = null;
    }
    
    this.isPlaying = false;
    this.currentTrack = null;
    this.duration = 0;
    this.currentTime = 0;
  }

  /**
   * Set volume
   * @param {number} volume - Volume level (0.0 to 1.0)
   */
  setVolume(volume) {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    Howler.volume(clampedVolume);
  }

  /**
   * Get current playback state
   * @returns {Object} Current state
   */
  getState() {
    return {
      isPlaying: this.isPlaying,
      currentTime: this.currentTime,
      duration: this.duration,
      track: this.currentTrack,
      progress: this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0
    };
  }

  /**
   * Start progress tracking interval
   */
  startProgressTracking() {
    this.stopProgressTracking();
    this.progressInterval = setInterval(() => {
      if (this.currentHowl && this.isPlaying) {
        this.currentTime = this.currentHowl.seek();
        if (this.onProgress) {
          this.onProgress({
            currentTime: this.currentTime,
            duration: this.duration,
            progress: this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0
          });
        }
      }
    }, 250); // Update every 250ms
  }

  /**
   * Stop progress tracking
   */
  stopProgressTracking() {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════════
  // SYNC-READY METHODS - These can be called externally for synchronized playback
  // ═══════════════════════════════════════════════════════════════════════════════

  /**
   * External play trigger - for sync integration
   * @param {string} songUrl - Audio URL
   * @param {number} time - Start time in seconds
   * @param {Object} metadata - Track metadata
   */
  async externalPlay(songUrl, time = 0, metadata = {}) {
    const track = {
      ...metadata,
      audioUrl: songUrl
    };
    return await this.play(track, time);
  }

  /**
   * External seek trigger - for sync integration
   * @param {number} time - Time in seconds
   */
  externalSeek(time) {
    this.seek(time);
  }

  /**
   * External pause trigger - for sync integration
   */
  externalPause() {
    this.pause();
  }

  /**
   * External resume trigger - for sync integration
   */
  externalResume() {
    this.resume();
  }

  /**
   * Get precise current time for sync
   * @returns {number} Current time in seconds
   */
  getCurrentTime() {
    if (this.currentHowl) {
      return this.currentHowl.seek();
    }
    return this.currentTime;
  }

  /**
   * Check if audio is ready for sync operations
   * @returns {boolean}
   */
  isReady() {
    return this.currentHowl !== null && this.duration > 0;
  }
}

// Export singleton instance
const audioPlayer = new AudioPlayer();

export default audioPlayer;
export { AudioPlayer };
