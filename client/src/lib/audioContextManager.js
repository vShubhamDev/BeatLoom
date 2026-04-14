/**
 * AudioContext Manager
 * 
 * Manages the Web Audio API AudioContext lifecycle:
 * - Lazy initialization
 * - Automated handling of browser autoplay policies (resume on user gesture)
 * - iOS Mute Switch bypass via silent audio loop
 * - Wake Lock integration to prevent device sleep
 * - Global access and state tracking
 */

const SILENCE_DATA_URL = "data:audio/wav;base64,UklGRigAAABXQVZFav7//v//f0JUn9//f0JUn9//f0JUn9//f0JUn9//f0JUn9//f0JUn9//f0JUn9//f0JUn9//";

class AudioContextManager {
  constructor() {
    this._context = null;
    this._isInitialized = false;
    this._silentAudio = null;
    this._wakeLock = null;
    this._userInteracted = false;
    
    // Bind methods
    this.handleInteraction = this.handleInteraction.bind(this);
    this.resume = this.resume.bind(this);
  }

  /**
   * Setup global interaction listeners
   * Call this early in the app lifecycle
   */
  setup() {
    if (typeof window === 'undefined') return;

    const events = ['click', 'touchstart', 'keydown', 'touchend'];
    events.forEach(event => {
      window.addEventListener(event, this.handleInteraction, { capture: true, once: false });
    });

    console.log('[AudioContextManager] Global interaction listeners attached');
    
    // Attempt to request wake lock if supported
    this.requestWakeLock();
    
    // Listen for visibility changes to re-request wake lock
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.requestWakeLock();
      }
    });
  }

  /**
   * Handle user interaction to unlock audio
   */
  async handleInteraction() {
    if (this._userInteracted && this.isRunning()) return;

    this._userInteracted = true;
    console.log('[AudioContextManager] User interaction detected, unlocking audio...');
    
    await this.resume();
    this.playSilentAudio();
    this.requestWakeLock();
    this.setupAudioSession();
  }

  /**
   * Get or create the AudioContext
   * @returns {AudioContext}
   */
  getContext() {
    if (typeof window === 'undefined') return null;
    
    if (!this._context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this._context = new AudioContextClass();
        this._isInitialized = true;
        console.log('[AudioContextManager] AudioContext created');
      }
    }
    return this._context;
  }

  /**
   * Resume the AudioContext
   * @returns {Promise<boolean>} Success status
   */
  async resume() {
    const ctx = this.getContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
        console.log('[AudioContextManager] AudioContext resumed');
      } catch (e) {
        console.warn('[AudioContextManager] Failed to resume AudioContext:', e);
      }
    }
    
    return ctx.state === 'running';
  }

  /**
   * Play silent audio in a loop
   * This keeps the audio session active on mobile and bypasses the mute switch on iOS
   */
  playSilentAudio() {
    if (typeof window === 'undefined') return;

    if (!this._silentAudio) {
      this._silentAudio = new Audio();
      this._silentAudio.src = SILENCE_DATA_URL;
      this._silentAudio.loop = true;
      this._silentAudio.volume = 0.01; // Nearly silent
    }

    if (this._silentAudio.paused) {
      this._silentAudio.play().then(() => {
        console.log('[AudioContextManager] Silent audio loop started (Mute switch bypass active)');
      }).catch(err => {
        console.warn('[AudioContextManager] Silent audio play blocked:', err);
      });
    }
  }

  /**
   * Request Screen Wake Lock to prevent device from sleeping
   */
  async requestWakeLock() {
    if (typeof window === 'undefined' || !navigator.wakeLock) return;

    try {
      if (!this._wakeLock) {
        this._wakeLock = await navigator.wakeLock.request('screen');
        this._wakeLock.onrelease = () => {
          this._wakeLock = null;
        };
        console.log('[AudioContextManager] Wake Lock active');
      }
    } catch (err) {
      console.warn(`[AudioContextManager] Wake Lock failed: ${err.name}, ${err.message}`);
    }
  }

  /**
   * Setup AudioSession (iOS 16.4+)
   */
  async setupAudioSession() {
    if (typeof window !== 'undefined' && navigator.audioSession) {
      try {
        // Set type to 'playback' to ensure audio continues in background/locked screen
        await navigator.audioSession.type = 'playback';
        console.log('[AudioContextManager] AudioSession set to playback');
      } catch (err) {
        console.warn('[AudioContextManager] Failed to set AudioSession type:', err);
      }
    }
  }

  /**
   * Check if context is suspended
   */
  isSuspended() {
    return this._context?.state === 'suspended';
  }

  /**
   * Check if context is running
   */
  isRunning() {
    return this._context?.state === 'running';
  }

  /**
   * Get current time
   */
  getCurrentTime() {
    return this._context?.currentTime ?? 0;
  }

  /**
   * Decode audio data
   */
  async decodeAudioData(arrayBuffer) {
    const ctx = this.getContext();
    if (!ctx) throw new Error('AudioContext not available');
    return ctx.decodeAudioData(arrayBuffer);
  }

  /**
   * Close the context
   */
  async close() {
    if (this._context && this._context.state !== 'closed') {
      await this._context.close();
      this._context = null;
      this._isInitialized = false;
    }
    if (this._silentAudio) {
      this._silentAudio.pause();
      this._silentAudio = null;
    }
    if (this._wakeLock) {
      await this._wakeLock.release();
      this._wakeLock = null;
    }
  }
}

// Singleton instance
export const audioContextManager = new AudioContextManager();

// Export helpers
export const setupAudioPolicy = () => audioContextManager.setup();
export const getAudioContext = () => audioContextManager.getContext();
export const resumeAudioContext = () => audioContextManager.resume();
export const isAudioContextSuspended = () => audioContextManager.isSuspended();
export const isAudioContextRunning = () => audioContextManager.isRunning();
