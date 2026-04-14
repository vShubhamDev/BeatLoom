/**
 * Native Audio Player Service
 * Uses HTML5 Audio API directly for better streaming support
 * Sync-ready structure for external control
 */

class AudioPlayer {
  constructor() {
    this.audio = null;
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
  }

  /**
   * Get proxy URL for CORS handling
   */
  getProxyUrl(url, trackId) {
    // Already proxied or local URLs - use as-is
    if (url.includes(window.location.host) && url.includes('/api/')) {
      return url;
    }
    
    // Cloudinary URLs have proper CORS - use directly
    if (url.includes('cloudinary.com') || url.includes('res.cloudinary.com')) {
      return url;
    }
    
    // YouTube URLs need special handling via proxy
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      return `${baseUrl}/api/audio?url=${encodeURIComponent(url)}`;
    }
    
    // Other external URLs - proxy through server
    if (!url.includes(window.location.host)) {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      return `${baseUrl}/api/stream/${encodeURIComponent(trackId || 'unknown')}?url=${encodeURIComponent(url)}`;
    }
    
    return url;
  }

  /**
   * Load and play a track
   */
  async play(track, startTime = 0) {
    try {
      if (!track?.audioUrl) {
        console.error('[AudioPlayer] No audio URL provided');
        return false;
      }

      // If same track is already loaded, just seek and play
      const audioUrl = this.getProxyUrl(track.audioUrl, track.id);
      if (this.audio && this.currentTrack?.audioUrl === track.audioUrl) {
        console.log('[AudioPlayer] Same track, resuming from', startTime);
        this.audio.currentTime = startTime;
        const playPromise = this.audio.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            this.isPlaying = true;
            this.startProgressTracking();
          }).catch(err => {
            console.error('[AudioPlayer] Resume failed:', err);
          });
        }
        return true;
      }

      // New track - stop current and load new
      this.stop();
      this.currentTrack = track;
      console.log('[AudioPlayer] Loading new track:', audioUrl);
      
      return new Promise((resolve) => {
        // Create new HTML5 Audio element - like YouTube-Player reference
        this.audio = new Audio();
        this.audio.crossOrigin = 'anonymous';
        this.audio.preload = 'auto';
        this.audio.autoplay = true; // KEY: Auto-play like YouTube-Player
        
        // Set up event handlers
        this.audio.onloadedmetadata = () => {
          console.log('[AudioPlayer] Metadata loaded, duration:', this.audio.duration);
          this.duration = this.audio.duration || 0;
        };
        
        this.audio.oncanplay = () => {
          console.log('[AudioPlayer] Audio can play, readyState:', this.audio.readyState);
        };
        
        this.audio.oncanplaythrough = () => {
          console.log('[AudioPlayer] Audio ready to play through, duration:', this.audio.duration);
          this.duration = this.audio.duration || 0;
          
          if (startTime > 0 && this.audio.currentTime !== startTime) {
            this.audio.currentTime = startTime;
          }
          
          // Try to play (autoplay should handle this, but double-check)
          const playPromise = this.audio.play();
          if (playPromise !== undefined) {
            playPromise
              .then(() => {
                console.log('[AudioPlayer] Playback started successfully');
                this.isPlaying = true;
                this.startProgressTracking();
                if (this.onLoad) this.onLoad(track);
                if (this.onPlay) this.onPlay(track, startTime);
                resolve(true);
              })
              .catch(err => {
                console.error('[AudioPlayer] Play failed (autoplay blocked?):', err);
                // Don't resolve yet - wait for user interaction
                this.isPlaying = false;
                // Store resolve for later when user interacts
                this._pendingResolve = resolve;
                if (this.onError) this.onError('play', err);
              });
          } else {
            // Older browsers without promise support
            this.isPlaying = true;
            this.startProgressTracking();
            if (this.onLoad) this.onLoad(track);
            if (this.onPlay) this.onPlay(track, startTime);
            resolve(true);
          }
        };
        
        this.audio.onplay = () => {
          this.isPlaying = true;
        };
        
        this.audio.onpause = () => {
          this.isPlaying = false;
          if (this.onPause) this.onPause(this.currentTrack);
        };
        
        this.audio.onended = () => {
          this.isPlaying = false;
          this.stopProgressTracking();
          if (this.onEnd) this.onEnd(this.currentTrack);
        };
        
        this.audio.onerror = (e) => {
          console.error('[AudioPlayer] Error:', e, 'Code:', this.audio.error?.code, 'Message:', this.audio.error?.message);
          this.isPlaying = false;
          if (this.onError) this.onError('load', this.audio.error);
          resolve(false);
        };
        
        this.audio.ontimeupdate = () => {
          this.currentTime = this.audio.currentTime;
        };
        
        // Set source and start loading
        this.audio.src = audioUrl;
        this.audio.load();
        
        // Timeout fallback
        setTimeout(() => {
          if (!this.duration && this.audio && this.audio.readyState < 3) {
            console.warn('[AudioPlayer] Load timeout - audio may still be loading');
          }
        }, 10000);
      });
      
    } catch (error) {
      console.error('[AudioPlayer] Play failed:', error);
      if (this.onError) this.onError('general', error);
      return false;
    }
  }

  pause() {
    if (this.audio && this.isPlaying) {
      this.audio.pause();
      this.isPlaying = false;
      this.stopProgressTracking();
      if (this.onPause) this.onPause(this.currentTrack);
    }
  }

  resume() {
    if (this.audio && !this.isPlaying) {
      this.audio.play()
        .then(() => {
          this.isPlaying = true;
          this.startProgressTracking();
          if (this.onPlay) this.onPlay(this.currentTrack, this.currentTime);
          // Resolve any pending promise from autoplay block
          if (this._pendingResolve) {
            this._pendingResolve(true);
            this._pendingResolve = null;
          }
        })
        .catch(err => {
          console.error('[AudioPlayer] Resume failed:', err);
        });
    }
  }

  seek(time) {
    if (this.audio) {
      const clampedTime = Math.max(0, Math.min(time, this.duration || this.audio.duration || 0));
      this.audio.currentTime = clampedTime;
      this.currentTime = clampedTime;
      if (this.onSeek) this.onSeek(clampedTime);
    }
  }

  stop() {
    this.stopProgressTracking();
    
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
      this.audio.load(); // Reset
      this.audio = null;
    }
    
    this.isPlaying = false;
    this.currentTrack = null;
    this.duration = 0;
    this.currentTime = 0;
  }

  setVolume(volume) {
    if (this.audio) {
      this.audio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      currentTime: this.currentTime,
      duration: this.duration,
      track: this.currentTrack,
      progress: this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0
    };
  }

  startProgressTracking() {
    this.stopProgressTracking();
    this.progressInterval = setInterval(() => {
      if (this.audio && this.isPlaying) {
        this.currentTime = this.audio.currentTime;
        this.duration = this.audio.duration || this.duration;
        if (this.onProgress) {
          this.onProgress({
            currentTime: this.currentTime,
            duration: this.duration,
            progress: this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0
          });
        }
      }
    }, 250);
  }

  stopProgressTracking() {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }

  // Sync-ready methods
  async externalPlay(songUrl, time = 0, metadata = {}) {
    const track = {
      ...metadata,
      audioUrl: songUrl
    };
    return await this.play(track, time);
  }

  externalSeek(time) {
    this.seek(time);
  }

  externalPause() {
    this.pause();
  }

  externalResume() {
    this.resume();
  }

  getCurrentTime() {
    return this.audio ? this.audio.currentTime : this.currentTime;
  }

  isReady() {
    return this.audio !== null && this.duration > 0;
  }
}

const audioPlayer = new AudioPlayer();
export default audioPlayer;
export { AudioPlayer };
