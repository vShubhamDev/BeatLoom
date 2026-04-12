/**
 * AudioContext Manager
 * 
 * Manages the Web Audio API AudioContext lifecycle:
 * - Lazy initialization (only creates context on first use)
 * - Handles browser autoplay policies (resume on user gesture)
 * - Provides global access to the audio context
 * - Tracks context state
 */

class AudioContextManager {
  constructor() {
    this._context = null;
    this._isInitialized = false;
  }

  /**
   * Get or create the AudioContext
   * @returns {AudioContext}
   */
  getContext() {
    if (!this._context) {
      this._context = new (window.AudioContext || window.webkitAudioContext)();
      this._isInitialized = true;
    }
    return this._context;
  }

  /**
   * Resume the AudioContext (required after user gesture for autoplay policy)
   * @returns {Promise<void>}
   */
  async resume() {
    const ctx = this.getContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (e) {}
    }
    return ctx.state === 'running';
  }

  /**
   * Check if context is in suspended state
   * @returns {boolean}
   */
  isSuspended() {
    return this._context?.state === 'suspended';
  }

  /**
   * Check if context is running
   * @returns {boolean}
   */
  isRunning() {
    return this._context?.state === 'running';
  }

  /**
   * Check if context has been initialized
   * @returns {boolean}
   */
  isInitialized() {
    return this._isInitialized;
  }

  /**
   * Get the current time from the audio context (high precision)
   * @returns {number} Current time in seconds
   */
  getCurrentTime() {
    return this._context?.currentTime ?? 0;
  }

  /**
   * Get output latency in milliseconds
   * @returns {number}
   */
  getOutputLatencyMs() {
    const rawMs = (this._context?.outputLatency ?? 0) * 1000;
    // Filter out garbage values (e.g., Bluetooth reporting 648ms)
    // Wired speakers (~24ms) are trustworthy
    const MAX_TRUSTWORTHY_LATENCY_MS = 100;
    if (rawMs > MAX_TRUSTWORTHY_LATENCY_MS) {
      console.warn(`[AudioContext] Ignoring outputLatency ${rawMs.toFixed(0)}ms (likely Bluetooth - use manual nudge)`);
      return 0;
    }
    return rawMs;
  }

  /**
   * Decode audio data from ArrayBuffer
   * @param {ArrayBuffer} arrayBuffer 
   * @returns {Promise<AudioBuffer>}
   */
  async decodeAudioData(arrayBuffer) {
    const ctx = this.getContext();
    return ctx.decodeAudioData(arrayBuffer);
  }

  /**
   * Close the audio context (cleanup)
   */
  async close() {
    if (this._context && this._context.state !== 'closed') {
      await this._context.close();
      this._context = null;
      this._isInitialized = false;
    }
  }
}

// Singleton instance
export const audioContextManager = new AudioContextManager();

// Convenience exports
export const getAudioContext = () => audioContextManager.getContext();
export const resumeAudioContext = () => audioContextManager.resume();
export const isAudioContextSuspended = () => audioContextManager.isSuspended();
export const isAudioContextRunning = () => audioContextManager.isRunning();
