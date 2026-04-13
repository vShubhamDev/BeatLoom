/**
 * Sync Store (Zustand)
 * 
 * Global state management for audio synchronization:
 * - NTP measurements and offset estimation
 * - Audio buffer cache with LRU eviction
 * - Playback tracking state
 * - Sync quality indicators
 */

import { create } from 'zustand';
import {
  NTP_CONSTANTS,
  calculateOffsetEstimate,
  resetProbeState,
  getProbeStats
} from './ntpSync';
import { audioContextManager } from './audioContextManager';
import { getApiUrl } from './config';

// LRU Cache configuration
const MAX_CACHED_BUFFERS = 3;

// Module-level tracking for ongoing fetches to prevent race conditions
const loadingPromises = new Map();

/**
 * @typedef {Object} AudioBufferState
 * @property {string} url
 * @property {'idle'|'loading'|'loaded'|'error'} status
 * @property {AudioBuffer|null} buffer
 * @property {number} [loadedBytes]
 * @property {number} [totalBytes]
 * @property {string} [error]
 */

/**
 * @typedef {Object} SyncState
 * @property {Array} syncMeasurements - NTP measurements
 * @property {number} offsetEstimate - Clock offset in ms
 * @property {number} roundTripEstimate - Average RTT in ms
 * @property {boolean} isSynced - Has enough measurements
 * @property {number} nudgeOffsetMs - Manual timing adjustment
 * @property {Object} probeStats - Probe pair statistics
 * 
 * @property {Map<string, AudioBufferState>} audioBuffers - URL -> buffer cache
 * @property {string[]} bufferAccessQueue - LRU tracking
 * 
 * @property {AudioBufferSourceNode|null} activeSourceNode
 * @property {number|null} ctxStartTime - When playback started (AudioContext time)
 * @property {number} ctxStartOffset - Position in track at start (seconds)
 * @property {number} playbackRate - Current playback rate
 * @property {boolean} isPlaying
 */

const initialState = {
  // NTP sync state
  syncMeasurements: [],
  offsetEstimate: 0,
  roundTripEstimate: 0,
  isSynced: false,
  nudgeOffsetMs: 0,
  probeStats: { totalSent: 0, pureCount: 0, impureCount: 0 },

  // Audio buffer cache
  audioBuffers: new Map(),
  bufferAccessQueue: [],

  // Playback tracking (Web Audio API)
  activeSourceNode: null,
  gainNode: null,
  ctxStartTime: null,
  ctxStartOffset: 0,
  playbackRate: 1.0,
  isPlaying: false,
  currentAudioUrl: null,
};

export const useSyncStore = create((set, get) => ({
  ...initialState,

  // ═══════════════════════════════════════════════════════════════════
  // NTP Sync Methods
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Add a new NTP measurement and recalculate offset
   */
  addMeasurement: (measurement) => {
    set((state) => {
      const measurements = [...state.syncMeasurements, measurement]
        .slice(-NTP_CONSTANTS.MAX_MEASUREMENTS);

      const { offsetEstimate, roundTripEstimate } = calculateOffsetEstimate(measurements);
      const isSynced = measurements.length >= 3;

      return {
        syncMeasurements: measurements,
        offsetEstimate,
        roundTripEstimate,
        isSynced,
        probeStats: getProbeStats(),
      };
    });
  },

  /**
   * Apply manual nudge adjustment
   */
  nudge: (amountMs) => {
    set((state) => ({
      nudgeOffsetMs: state.nudgeOffsetMs + amountMs,
    }));
  },

  /**
   * Reset nudge to zero
   */
  resetNudge: () => {
    set({ nudgeOffsetMs: 0 });
  },

  /**
   * Get effective offset (NTP + nudge)
   */
  getEffectiveOffset: () => {
    const state = get();
    return state.offsetEstimate + state.nudgeOffsetMs;
  },

  /**
   * Reset all NTP state (on disconnect/reconnect)
   */
  resetSync: () => {
    resetProbeState();
    set({
      syncMeasurements: [],
      offsetEstimate: 0,
      roundTripEstimate: 0,
      isSynced: false,
      probeStats: { totalSent: 0, pureCount: 0, impureCount: 0 },
    });
  },

  // ═══════════════════════════════════════════════════════════════════
  // Audio Buffer Cache Methods
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Get buffer state for a URL
   */
  getBufferState: (url) => {
    return get().audioBuffers.get(url) ?? { url, status: 'idle', buffer: null };
  },

  /**
   * Load audio buffer from URL
   * Follows beatsync pattern of waiting for ongoing loads
   */
  loadAudioBuffer: async (url) => {
    // 1. If we are already fetching this exact URL, return the existing promise
    if (loadingPromises.has(url)) {
      return loadingPromises.get(url);
    }

    const state = get();
    const existing = state.audioBuffers.get(url);

    // 2. If already loaded in state, return the buffer
    if (existing?.status === 'loaded' && existing.buffer) {
      // Update LRU access order
      set((s) => ({
        bufferAccessQueue: [...s.bufferAccessQueue.filter(u => u !== url), url],
      }));
      return existing.buffer;
    }

    // 3. Create a promise for this fetch
    const loadPromise = (async () => {
      // Mark as loading in store state
      set((s) => {
        const newBuffers = new Map(s.audioBuffers);
        newBuffers.set(url, { url, status: 'loading', buffer: null });
        return { audioBuffers: newBuffers };
      });

      try {
        let fetchUrl = url;
        
        // Handle environment-specific URL resolution (localhost vs LAN IP)
        if (typeof window !== 'undefined') {
          const currentHostname = window.location.hostname;
          
          if (fetchUrl.startsWith('http')) {
            try {
              const parsed = new URL(fetchUrl);
              // If the URL is saved as localhost but we are on a LAN IP (e.g. mobile testing)
              if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
                if (currentHostname !== 'localhost' && currentHostname !== '127.0.0.1') {
                  parsed.hostname = currentHostname;
                  fetchUrl = parsed.toString();
                  console.log(`[SyncStore] Resolved localhost to LAN IP: ${fetchUrl}`);
                }
              }
            } catch (e) {
              console.warn('[SyncStore] Failed to parse audio URL for hostname resolution', e);
            }
          } else if (fetchUrl.startsWith('/uploads/')) {
            // Absolute path starting from root, resolve to API server
            const baseApiUrl = getApiUrl();
            fetchUrl = `${baseApiUrl}${fetchUrl}`;
          }
        }

        console.log(`[SyncStore] Fetching audio buffer from: ${fetchUrl}`);
        const response = await fetch(fetchUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch audio: ${response.status} ${response.statusText}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        
        // Use the managed audio context to decode
        const audioBuffer = await audioContextManager.decodeAudioData(arrayBuffer);

        // 4. Update store state with the loaded buffer and handle LRU eviction
        set((s) => {
          const newBuffers = new Map(s.audioBuffers);
          let newQueue = [...s.bufferAccessQueue.filter(u => u !== url), url];

          if (newQueue.length > MAX_CACHED_BUFFERS) {
            const evictUrl = newQueue.shift();
            newBuffers.delete(evictUrl);
            console.log(`[SyncStore] Evicted old buffer from cache: ${evictUrl}`);
          }

          newBuffers.set(url, { url, status: 'loaded', buffer: audioBuffer });
          return { audioBuffers: newBuffers, bufferAccessQueue: newQueue };
        });

        return audioBuffer;
      } catch (error) {
        set((s) => {
          const newBuffers = new Map(s.audioBuffers);
          newBuffers.set(url, { url, status: 'error', buffer: null, error: error.message });
          return { audioBuffers: newBuffers };
        });
        throw error;
      }
    })();

    // Track the promise
    loadingPromises.set(url, loadPromise);

    try {
      const result = await loadPromise;
      return result;
    } finally {
      // Clean up tracking regardless of success/fail
      loadingPromises.delete(url);
    }
  },

  // ═══════════════════════════════════════════════════════════════════
  // Web Audio Playback Methods
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Schedule playback at a specific server time
   * 
   * @param {Object} params
   * @param {number} params.startTime - Server timestamp to start
   * @param {number} params.position - Position in track (ms)
   * @param {string} params.audioUrl - URL of audio to play
   * @param {number} [params.volume] - Volume 0-1
   */
  schedulePlayback: async ({ startTime, position = 0, audioUrl, volume = 1.0 }) => {
    const state = get();
    const ctx = audioContextManager.getContext();

    // Ensure context is running
    await audioContextManager.resume();

    // Load buffer if needed
    let buffer = state.audioBuffers.get(audioUrl)?.buffer;
    if (!buffer) {
      buffer = await get().loadAudioBuffer(audioUrl);
    }
    if (!buffer) {
      console.error('[WebAudio] No buffer available for', audioUrl);
      return;
    }

    // Stop any existing playback
    get().stopPlayback();

    // Create new source node (one-shot)
    const sourceNode = ctx.createBufferSource();
    sourceNode.buffer = buffer;

    // Create gain node for volume control
    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;

    // Connect: source -> gain -> destination
    sourceNode.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Time calculations
    // CHANGE: offset is serverTime - localTime, so serverNow = local + offset
    const effectiveOffset = get().getEffectiveOffset();
    const serverNow = Date.now() + effectiveOffset;
    // startTime is server timestamp, serverNow is current time in server clock
    let delaySec = (startTime - serverNow) / 1000;
    let offsetSec = position / 1000;

    // Handle "late" starts - skip forward in audio
    if (delaySec < 0) {
      offsetSec += Math.abs(delaySec);
      delaySec = 0;
    }

    // Clamp offset to buffer duration
    offsetSec = Math.min(offsetSec, buffer.duration - 0.1);
    offsetSec = Math.max(0, offsetSec);

    // Schedule playback
    const targetCtxTime = ctx.currentTime + delaySec;
    sourceNode.start(targetCtxTime, offsetSec);

    // Handle end of track
    sourceNode.onended = () => {
      set({ isPlaying: false, activeSourceNode: null });
    };

    set({
      activeSourceNode: sourceNode,
      gainNode,
      ctxStartTime: targetCtxTime,
      ctxStartOffset: offsetSec,
      playbackRate: 1.0,
      isPlaying: true,
      currentAudioUrl: audioUrl,
    });

    console.log('[WebAudio] Scheduled', {
      delaySec: delaySec.toFixed(3),
      offsetSec: offsetSec.toFixed(3),
      targetCtxTime: targetCtxTime.toFixed(3),
    });
  },

  /**
   * Stop current playback
   */
  stopPlayback: () => {
    const state = get();
    if (state.activeSourceNode) {
      try {
        state.activeSourceNode.stop();
      } catch (e) {
        // May already be stopped
      }
      state.activeSourceNode.disconnect();
    }
    if (state.gainNode) {
      state.gainNode.disconnect();
    }
    set({
      activeSourceNode: null,
      gainNode: null,
      ctxStartTime: null,
      isPlaying: false,
    });
  },

  /**
   * Get current playback position in milliseconds
   */
  getCurrentPosition: () => {
    const state = get();
    if (!state.activeSourceNode || !state.ctxStartTime) return 0;

    const ctx = audioContextManager.getContext();
    if (ctx.currentTime < state.ctxStartTime) {
      // Scheduled but not started yet
      return state.ctxStartOffset * 1000;
    }

    const elapsedSec = ctx.currentTime - state.ctxStartTime;
    return (state.ctxStartOffset + (elapsedSec * state.playbackRate)) * 1000;
  },

  /**
   * Set volume
   */
  setVolume: (volume) => {
    const state = get();
    if (state.gainNode) {
      state.gainNode.gain.value = Math.max(0, Math.min(1, volume));
    }
  },

  /**
   * Adjust playback rate for drift correction
   */
  setPlaybackRate: (rate) => {
    const state = get();
    if (state.activeSourceNode) {
      // Re-baseline position tracking
      const currentPos = get().getCurrentPosition();
      const ctx = audioContextManager.getContext();

      set({
        ctxStartOffset: currentPos / 1000,
        ctxStartTime: ctx.currentTime,
        playbackRate: rate,
      });

      state.activeSourceNode.playbackRate.value = rate;
    }
  },

  // ═══════════════════════════════════════════════════════════════════
  // Drift Correction
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Calculate current drift from expected position
   * 
   * @param {number} expectedPosition - Expected position in ms (from server)
   * @returns {{ drift: number, strategy: 'none'|'playback_rate'|'hard_seek' }}
   */
  calculateDrift: (expectedPosition) => {
    const actual = get().getCurrentPosition();
    const drift = actual - expectedPosition;

    const DEAD_ZONE_MS = 30;
    const HARD_SEEK_MS = 500;

    let strategy = 'none';
    if (Math.abs(drift) > HARD_SEEK_MS) {
      strategy = 'hard_seek';
    } else if (Math.abs(drift) > DEAD_ZONE_MS) {
      strategy = 'playback_rate';
    }

    return { drift, strategy };
  },

  /**
   * Apply drift correction
   */
  correctDrift: (drift) => {
    const DEAD_ZONE_MS = 30;

    if (Math.abs(drift) < DEAD_ZONE_MS) {
      // In dead zone - reset to normal speed if needed
      const state = get();
      if (state.playbackRate !== 1.0) {
        get().setPlaybackRate(1.0);
      }
      return;
    }

    // Subtle rate adjustments
    let rate = 1.0;
    if (drift < -DEAD_ZONE_MS) {
      rate = 1.015; // Speed up slightly
    } else if (drift > DEAD_ZONE_MS) {
      rate = 0.985; // Slow down slightly
    }

    get().setPlaybackRate(rate);
  },

  // ═══════════════════════════════════════════════════════════════════
  // Reset
  // ═══════════════════════════════════════════════════════════════════

  resetAll: () => {
    get().stopPlayback();
    get().resetSync();
    set({
      audioBuffers: new Map(),
      bufferAccessQueue: [],
    });
  },
}));
