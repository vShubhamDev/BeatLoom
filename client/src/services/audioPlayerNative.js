/**
 * Native Audio Player Service
 * Uses HTML5 Audio API directly for better streaming support
 * Sync-ready structure for external control
 */

import { getApiUrl } from '../lib/config';
import { epochNow } from '../lib/ntpSync';
import { audioContextManager } from '../lib/audioContextManager';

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

    // Time offset (NTP compensation)
    this.timeOffset = 0;

    // Sync state for drift correction
    this.serverStartTime = 0;
    this.initialPosition = 0;
    this.driftCheckInterval = null;
  }

  /**
   * Set the time offset for NTP synchronization
   */
  setTimeOffset(offset) {
    this.timeOffset = offset;
    console.log(`[AudioPlayer] Sync offset updated: ${offset.toFixed(2)}ms`);

    // If already playing, our expected position might change. 
    // Drift correction will handle this on the next tick.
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
      const apiUrl = getApiUrl();
      return `${apiUrl}/api/audio?url=${encodeURIComponent(url)}`;
    }

    // Other external URLs - proxy through server
    if (!url.includes(window.location.host)) {
      const apiUrl = getApiUrl();
      return `${apiUrl}/api/stream/${encodeURIComponent(trackId || 'unknown')}?url=${encodeURIComponent(url)}`;
    }

    return url;
  }

  /**
   * Load and play a track
   */
  /**
   * Load and play a track
   * @param {Object} track - Track object
   * @param {number} startTime - Position in track (seconds)
   * @param {number} [serverTimeToExecute] - Future server timestamp to actually start playback
   */
  async play(track, startTime = 0, serverTimeToExecute = 0) {
    try {
      if (!track?.audioUrl) {
        console.error('[AudioPlayer] No audio URL provided');
        return false;
      }

      // If same track is already loaded, just seek and handle scheduling
      const audioUrl = this.getProxyUrl(track.audioUrl, track.id);
      if (this.audio && this.currentTrack?.audioUrl === track.audioUrl) {
        console.log('[AudioPlayer] Same track, handling update from', startTime);

        const now = epochNow() + this.timeOffset;

        // Clear any existing wait timer
        if (this._startTimer) {
          clearTimeout(this._startTimer);
          this._startTimer = null;
        }

        // Reset playback rate from any drift correction
        this.audio.playbackRate = 1.0;

        const executeAction = () => {
          this.audio.currentTime = startTime;
          this.serverStartTime = serverTimeToExecute;
          this.initialPosition = startTime;
          
          const playPromise = this.audio.play();
          if (playPromise !== undefined) {
            playPromise.then(() => {
              this.isPlaying = true;
              this.startProgressTracking();
              this.startDriftCorrection();
            }).catch(err => {
              console.error('[AudioPlayer] Resume failed:', err);
            });
          }
        };

        if (serverTimeToExecute > now) {
          const delay = serverTimeToExecute - now;
          console.log(`[AudioPlayer] Scheduling resume in ${delay.toFixed(1)}ms`);
          this._startTimer = setTimeout(executeAction, delay);
        } else {
          executeAction();
        }

        return true;
      }

      // New track - stop current and load new
      this.stop();
      this.currentTrack = track;
      console.log('[AudioPlayer] Loading new track:', audioUrl);

      return new Promise((resolve) => {
        // Create new HTML5 Audio element
        this.audio = new Audio();
        this.audio.crossOrigin = 'anonymous';
        this.audio.preload = 'auto';
        this.audio.autoplay = false; // Manual control for sync

        // Timer for scheduled start
        if (this._startTimer) {
          clearTimeout(this._startTimer);
          this._startTimer = null;
        }

        const startPlayback = () => {
          const now = epochNow() + this.timeOffset;
          let effectiveStartPos = startTime;
          let delay = 0;

          if (serverTimeToExecute > 0) {
            delay = serverTimeToExecute - now;
            if (delay < 0) {
              // We are late! Skip forward
              effectiveStartPos += Math.abs(delay) / 1000;
              delay = 0;
            }
          }

          const execute = () => {
            if (!this.audio) return;
            this.audio.currentTime = effectiveStartPos;
            this.serverStartTime = serverTimeToExecute;
            this.initialPosition = startTime; // Original requested pos, not the effective one
            
            this.audio.play()
              .then(() => {
                console.log('[AudioPlayer] Playback started successfully');
                this.isPlaying = true;
                this.startProgressTracking();
                this.startDriftCorrection();
                if (this.onLoad) this.onLoad(track);
                if (this.onPlay) this.onPlay(track, effectiveStartPos);
                resolve(true);
              })
              .catch(err => {
                console.error('[AudioPlayer] Play failed (autoplay blocked?):', err);
                this.isPlaying = false;
                this._pendingResolve = resolve;
                if (this.onError) this.onError('play', err);
              });
          };


          if (delay > 0) {
            console.log(`[AudioPlayer] Waiting ${delay}ms for scheduled start`);
            this._startTimer = setTimeout(execute, delay);
          } else {
            execute();
          }
        };

        // Set up event handlers
        this.audio.onloadedmetadata = () => {
          this.duration = this.audio.duration || 0;
        };

        this.audio.oncanplaythrough = () => {
          if (this.isPlaying) return; // Already triggered
          console.log('[AudioPlayer] Ready to play through, triggering start logic');
          startPlayback();
        };

        this.audio.onplay = () => {
          this.isPlaying = true;
        };

        this.audio.onpause = () => {
          this.isPlaying = false;
          this.stopDriftCorrection();
          if (this.onPause) this.onPause(this.currentTrack);
        };


        this.audio.onended = () => {
          console.log('[AudioPlayer] Track ended naturally');
          this.isPlaying = false;
          this.stopProgressTracking();
          this.stopDriftCorrection();
          // Reset playback rate
          if (this.audio) this.audio.playbackRate = 1.0;
          if (this.onEnd) this.onEnd(this.currentTrack);
        };

        this.audio.onerror = (e) => {
          console.error('[AudioPlayer] Error:', e);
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
          if (!this.isPlaying && this.audio && this.audio.readyState < 2) {
            console.warn('[AudioPlayer] Load timeout');
            resolve(false);
          }
        }, 15000);
      });

    } catch (error) {
      console.error('[AudioPlayer] Play failed:', error);
      if (this.onError) this.onError('general', error);
      return false;
    }
  }

  async preloadTrack(track) {
    if (!track?.audioUrl) return false;

    // If same track is already loaded, resolve immediately
    const audioUrl = this.getProxyUrl(track.audioUrl, track.id);
    if (this.audio && this.currentTrack?.audioUrl === track.audioUrl) {
      if (this.audio.readyState >= 3) return true; // HAVE_FUTURE_DATA
    }

    this.stop();
    this.currentTrack = track;

    return new Promise((resolve) => {
      this.audio = new Audio();
      this.audio.crossOrigin = 'anonymous';
      this.audio.preload = 'auto';
      this.audio.autoplay = false;

      this.audio.onloadedmetadata = () => {
        this.duration = this.audio.duration || 0;
      };

      this.audio.oncanplaythrough = () => {
        console.log(`[AudioPlayer] preload complete for ${audioUrl}`);
        resolve(true);
      };

      this.audio.onerror = () => {
        resolve(false);
      };

      this.audio.src = audioUrl;
      this.audio.load();

      // Resolve anyway after 8 seconds to avoid locking up the room
      setTimeout(() => resolve(true), 8000);
    });
  }

  pause() {
    if (this.audio && this.isPlaying) {
      this.audio.pause();
      this.isPlaying = false;
      this.stopProgressTracking();
      this.stopDriftCorrection();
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
    this.stopDriftCorrection();

    // Clear any scheduled start timer
    if (this._startTimer) {
      clearTimeout(this._startTimer);
      this._startTimer = null;
    }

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
    this.serverStartTime = 0;
    this.initialPosition = 0;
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

  startDriftCorrection() {
    this.stopDriftCorrection();
    if (!this.serverStartTime) return;

    this.driftCheckInterval = setInterval(() => {
      if (!this.audio || !this.isPlaying || !this.serverStartTime) return;
      
      // Skip correction if the audio is still loading/buffering
      if (this.audio.readyState < 3) return; 

      const serverNow = epochNow() + this.timeOffset;
      const elapsedServerMs = serverNow - this.serverStartTime;
      const expectedPos = this.initialPosition + (elapsedServerMs / 1000);

      // actualPos comes from the audio hardware clock
      const actualPos = this.audio.currentTime;
      const drift = actualPos - expectedPos; // positive if we are ahead (fast), negative if behind (slow)
      const absDrift = Math.abs(drift);

      /**
       * DRIFT CORRECTION STRATEGY
       * 
       * Audio drift happens because hardware oscillators (crystal clocks) on different 
       * devices run at slightly different speeds. 
       * - A 'fast' device will have actualPos > expectedPos (drift > 0).
       * - A 'slow' device will have actualPos < expectedPos (drift < 0).
       */

      // Tier 1: Dead Zone (< 30ms)
      // Imperceptible drift. We do nothing to maintain stability and avoid "flutter".
      if (absDrift < 0.030) {
        if (this.audio.playbackRate !== 1.0) {
          console.log('[Drift] Back to normal speed (drift within deadzone)');
          this.audio.playbackRate = 1.0;
        }
      } 
      // Tier 2: Soft Correction (30ms - 500ms)
      // Adjust playback rate slightly to gently bring the device back into sync.
      // The user will not hear this pitch shift, but it will align the devices over a few seconds.
      else if (absDrift < 0.500) {
        // DRIFT CALCULATION EXPLANATION:
        // If drift > 0: ACTUAL POS > EXPECTED POS.
        // This device is FIRST (ahead of the group). We slow down to wait.
        // If drift < 0: ACTUAL POS < EXPECTED POS.
        // This device is SLOW (lagging behind the group). We speed up to catch up.
        
        const targetRate = drift > 0 ? 0.985 : 1.015;
        
        if (Math.abs(this.audio.playbackRate - targetRate) > 0.001) {
          const stateLabel = drift > 0 ? "FIRST (ahead)" : "SLOW (lagging)";
          console.log(`[Drift] Device is ${stateLabel}. Adjusting playbackRate to ${targetRate} (Drift: ${(drift * 1000).toFixed(1)}ms)`);
          this.audio.playbackRate = targetRate;
        }
      } 
      // Tier 3: Hard Seek (> 500ms)
      // Significant drift (e.g., after a network spike or device sleep).
      // Perform a hard seek to the correct position.
      else {
        console.log(`[Drift] Hard seek required. Large drift detected: ${(drift * 1000).toFixed(1)}ms`);
        this.audio.currentTime = expectedPos;
        this.audio.playbackRate = 1.0;
      }
    }, 1500); // Check every 1.5 seconds for steady stability
  }

  

  stopDriftCorrection() {
    if (this.driftCheckInterval) {
      clearInterval(this.driftCheckInterval);
      this.driftCheckInterval = null;
    }
  }


  // Sync-ready methods
  async externalPlay(songUrl, time = 0, metadata = {}, serverTimeToExecute = 0) {
    const track = {
      ...metadata,
      audioUrl: songUrl
    };
    return await this.play(track, time, serverTimeToExecute);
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
