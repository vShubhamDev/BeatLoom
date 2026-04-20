/**
 * AudioContext Manager
 * 
 * Manages the Web Audio API AudioContext lifecycle:
 * - Lazy initialization
 * - Automated handling of browser autoplay policies (resume on user gesture)
 * - iOS Mute Switch bypass via silent audio loop
 * - Wake Lock integration to prevent device sleep and WiFi PSM
 * - Global access and state tracking
 * - Bluetooth keepalive signal to prevent connection latency
 * - iOS 18+ "interrupted" state handling
 */

const SILENCE_DATA_URL = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==";

// Constants for effect chain
const LOW_PASS_CONSTANTS = {
  MIN_FREQ: 200,
  MAX_FREQ: 22050
};

class AudioContextManager {
  constructor() {
    this._context = null;
    this._isInitialized = false;
    this._silentAudio = null;
    this._wakeLock = null;
    this._userInteracted = false;
    this._hasRegisteredGestureListeners = false;
    
    // Audio graph nodes
    this._masterGain = null;
    this._lowPassFilter = null;
    this._keepalive = null;
    
    // Bind methods
    this.handleInteraction = this.handleInteraction.bind(this);
    this.resume = this.resume.bind(this);
    this.requestWakeLock = this.requestWakeLock.bind(this);
  }

  /**
   * Setup global interaction listeners
   */
  setup() {
    if (typeof window === 'undefined') return;
    if (this._hasRegisteredGestureListeners) return;

    const events = ['click', 'touchstart', 'keydown', 'touchend'];
    events.forEach(event => {
      window.addEventListener(event, this.handleInteraction, { capture: true, passive: true });
    });

    this._hasRegisteredGestureListeners = true;
    console.log('[AudioContextManager] Global interaction listeners attached');
    
    // Attempt wake lock and visibility listeners
    this.requestWakeLock();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.requestWakeLock();
      }
    });
  }

  /**
   * iOS 18+ uses a non-standard "interrupted" state
   */
  isPaused(state) {
    return state === 'suspended' || state === 'interrupted';
  }

  /**
   * Handle user interaction to unlock audio
   */
  async handleInteraction() {
    if (this._userInteracted && this.isRunning()) return;

    this._userInteracted = true;
    console.log('[AudioContextManager] Interaction detected, unlocking...');
    
    await this.resume();
    this.playSilentAudio();
    this.setupAudioSession();
  }

  /**
   * Get or create the AudioContext with robust audio graph
   */
  getContext() {
    if (typeof window === 'undefined') return null;
    
    if (!this._context || this._context.state === 'closed') {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this._context = new AudioContextClass();
        this._isInitialized = true;
        this.setupAudioGraph();
        console.log('[AudioContextManager] AudioContext initialized with master graph');
      }
    }
    return this._context;
  }

  /**
   * Setup the core audio graph: input -> lowPass -> masterGain -> destination
   */
  setupAudioGraph() {
    if (!this._context) return;

    // 1. Low pass filter (for future effects or anti-jitter)
    this._lowPassFilter = this._context.createBiquadFilter();
    this._lowPassFilter.type = "lowpass";
    this._lowPassFilter.frequency.value = LOW_PASS_CONSTANTS.MAX_FREQ;
    
    // 2. Master Gain
    this._masterGain = this._context.createGain();
    this._masterGain.gain.value = 1.0;

    // Connect chain
    this._lowPassFilter.connect(this._masterGain);
    this._masterGain.connect(this._context.destination);

    // 3. Bluetooth Keepalive
    // Prevents A2DP buffer from resettling between tracks.
    // Uses an inaudible quiet signal (-80dB) at 1Hz.
    try {
      this._keepalive = this._context.createOscillator();
      this._keepalive.frequency.value = 1;
      const keepaliveGain = this._context.createGain();
      keepaliveGain.gain.value = 0.0001; 
      this._keepalive.connect(keepaliveGain);
      keepaliveGain.connect(this._lowPassFilter);
      this._keepalive.start();
      console.log('[AudioContextManager] Bluetooth keepalive active');
    } catch (e) {
      console.warn('[AudioContextManager] Failed to start keepalive:', e);
    }
  }

  /**
   * Get the entry node for audio sources
   */
  getInputNode() {
    if (!this._lowPassFilter) this.getContext();
    return this._lowPassFilter;
  }

  /**
   * Resume the AudioContext, handling iOS 18 "interrupted" state
   */
  async resume() {
    const ctx = this.getContext();
    if (!ctx) return false;

    if (this.isPaused(ctx.state)) {
      try {
        await ctx.resume();
        console.log(`[AudioContextManager] Resumed from ${ctx.state}`);
      } catch (e) {
        console.warn('[AudioContextManager] Resume failed:', e);
      }
    }
    
    await this.requestWakeLock();
    return ctx.state === 'running';
  }

  /**
   * Legacy iOS mute-switch bypass via silent audio loop
   */
  playSilentAudio() {
    if (typeof window === 'undefined') return;
    if (navigator.audioSession) return; // iOS 16.4+ handles this natively

    if (!this._silentAudio) {
      this._silentAudio = new Audio();
      this._silentAudio.src = SILENCE_DATA_URL;
      this._silentAudio.loop = true;
      this._silentAudio.xWebKitAirPlay = "deny";
      this._silentAudio.disableRemotePlayback = true;
    }

    if (this._silentAudio.paused) {
      this._silentAudio.play()
        .then(() => console.log('[AudioContextManager] Legacy iOS bypass active'))
        .catch(() => {});
    }
  }

  /**
   * Request Screen Wake Lock to prevent WiFi PSM buffering
   */
  async requestWakeLock() {
    if (typeof window === 'undefined' || !navigator.wakeLock) return;
    if (this._wakeLock) return;

    try {
      this._wakeLock = await navigator.wakeLock.request('screen');
      this._wakeLock.onrelease = () => { this._wakeLock = null; };
      console.log('[AudioContextManager] Wake Lock acquired');
    } catch (err) {
      // Best effort
    }
  }

  /**
   * Setup AudioSession for iOS 16.4+
   */
  async setupAudioSession() {
    if (typeof window !== 'undefined' && navigator.audioSession) {
      try {
        navigator.audioSession.type = 'playback';
        console.log('[AudioContextManager] AudioSession: playback');
      } catch (err) {
        console.warn('[AudioContextManager] AudioSession failed:', err);
      }
    }
  }

  /**
   * Master Volume Control
   */
  setVolume(value, rampTime = 0.1) {
    if (!this._masterGain || !this._context) return;
    const now = this._context.currentTime;
    const v = Math.max(0, Math.min(1, value));
    
    this._masterGain.gain.cancelScheduledValues(now);
    this._masterGain.gain.setValueAtTime(this._masterGain.gain.value, now);
    this._masterGain.gain.linearRampToValueAtTime(v, now + rampTime);
  }

  /**
   * Helpers
   */
  isRunning() { return this._context?.state === 'running'; }
  getCurrentTime() { return this._context?.currentTime ?? 0; }
  
  /**
   * Read the browser's outputLatency, filtering out garbage values (e.g. Bluetooth reporting 648ms).
   * Wired speakers (~24ms) are trustworthy. Bluetooth users should use manual nudge.
   */
  getFilteredOutputLatencyMs() {
    const ctx = this.getContext();
    if (!ctx) return 0;
    
    // outputLatency is in seconds, convert to ms
    const rawMs = (ctx.outputLatency || 0) * 1000;
    
    // Filter out extreme values (often reported by Bluetooth devices)
    const MAX_TRUSTWORTHY_OUTPUT_LATENCY_MS = 100;
    if (rawMs > MAX_TRUSTWORTHY_OUTPUT_LATENCY_MS) {
      console.warn(`[OutputLatency] ignoring ${rawMs.toFixed(0)}ms (likely Bluetooth garbage — use nudge)`);
      return 0;
    }
    return rawMs;
  }
  
  async decodeAudioData(arrayBuffer) {
    const ctx = this.getContext();
    return ctx.decodeAudioData(arrayBuffer);
  }

  perfTimeToAudioTime(perfTimeMs) {
    const ctx = this.getContext();
    if (!ctx) return perfTimeMs / 1000;
    const ts = ctx.getOutputTimestamp();
    if (!ts.contextTime || !ts.performanceTime) {
      return ctx.currentTime + (perfTimeMs - performance.now()) / 1000;
    }
    return ts.contextTime + (perfTimeMs - ts.performanceTime) / 1000;
  }

  async close() {
    if (this._context && this._context.state !== 'closed') {
      await this._context.close();
      this._context = null;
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

export const audioContextManager = new AudioContextManager();
export const setupAudioPolicy = () => audioContextManager.setup();
export const getAudioContext = () => audioContextManager.getContext();
export const resumeAudioContext = () => audioContextManager.resume();
export const isAudioContextRunning = () => audioContextManager.isRunning();

