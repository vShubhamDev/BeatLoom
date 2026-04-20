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
  getProbeStats,
  epochNow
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

  // Connection metadata
  lastMessageReceivedTime: 0,
  didRestoreNudge: false,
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
   * Apply manual nudge adjustment.
   * If playing, we restart playback immediately to apply the new timing offset.
   */
  nudge: (amountMs) => {
    set((state) => ({
      nudgeOffsetMs: state.nudgeOffsetMs + amountMs,
    }));

    const state = get();
    if (state.isPlaying && state.currentAudioUrl) {
      console.log(`[Sync] Nudge applied (${amountMs}ms), restarting for instant alignment`);
      get().schedulePlayback({
        startTime: epochNow() + get().getEffectiveOffset(), // Start NOW with new nudge
        position: get().getCurrentPosition(),
        audioUrl: state.currentAudioUrl,
        volume: state.gainNode?.gain.value || 1.0
      });
    }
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

    // Time calculations
    const offset = get().getEffectiveOffset();
    const serverNow = epochNow() + offset;
    
    // Calculate raw wait time in seconds
    let delaySec = (startTime - serverNow) / 1000;
    let offsetSec = position / 1000;

    // Local Retry Logic (from Beatsync):
    // If the scheduled time has already passed or is too close (missed deadline),
    // reschedule locally with a small buffer to ensure smooth startup.
    const SCHEDULING_BUFFER_SEC = 0.050; // 50ms buffer
    if (delaySec < SCHEDULING_BUFFER_SEC) {
      const missedByMs = (SCHEDULING_BUFFER_SEC - delaySec) * 1000;
      // If we missed by more than 50ms, we are genuinely late.
      // Reschedule in the future (e.g. 200ms from now) and skip the track forward accordingly.
      const retryDelayMs = Math.min(missedByMs + 200, 2000);
      const retryDelaySec = retryDelayMs / 1000;
      
      const elapsedSinceTargetSec = (serverNow - startTime) / 1000;
      const trackPositionAtRetry = offsetSec + elapsedSinceTargetSec + retryDelaySec;

      console.warn(
        `[WebAudio] Missed deadline by ${missedByMs.toFixed(0)}ms, rescheduling in ${retryDelayMs.toFixed(0)}ms at track position ${trackPositionAtRetry.toFixed(2)}s`
      );
      
      // Update parameters for the actual start
      delaySec = retryDelaySec;
      offsetSec = trackPositionAtRetry;
    }

    // Clamp offset to buffer duration
    offsetSec = Math.min(offsetSec, buffer.duration - 0.1);
    offsetSec = Math.max(0, offsetSec);

    // Create new source node (one-shot)
    const sourceNode = ctx.createBufferSource();
    sourceNode.buffer = buffer;

    // Create gain node for volume control
    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;

    // Connect: source -> gain -> destination
    sourceNode.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Schedule playback with output latency compensation
    const outputLatencyMs = audioContextManager.getFilteredOutputLatencyMs();
    const targetCtxTime = ctx.currentTime + Math.max(0, delaySec - (outputLatencyMs / 1000));
    
    try {
      sourceNode.start(targetCtxTime, offsetSec);
    } catch (e) {
      console.error('[WebAudio] Failed to start source node:', e);
      return;
    }

    // Handle end of track (Natural end detection from Beatsync)
    sourceNode.onended = () => {
      const currentState = get();
      if (currentState.activeSourceNode === sourceNode) {
        // Calculate if it ended naturally or was stopped
        const expectedEndTime = currentState.ctxStartTime + (buffer.duration - currentState.ctxStartOffset) / currentState.playbackRate;
        const endedNaturally = Math.abs(ctx.currentTime - expectedEndTime) < 0.5;
        
        if (endedNaturally) {
          console.log('[WebAudio] Track ended naturally');
        }
        set({ isPlaying: false, activeSourceNode: null });
      }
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
        state.activeSourceNode.onended = null; // Prevent recursion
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
    const ctxTime = ctx.currentTime;
    
    if (ctxTime < state.ctxStartTime) {
      // Scheduled but not started yet
      return state.ctxStartOffset * 1000;
    }

    const elapsedSec = ctxTime - state.ctxStartTime;
    // Account for playbackRate in position calculation
    const positionSec = state.ctxStartOffset + (elapsedSec * state.playbackRate);
    
    // Clamp to buffer duration if available
    const duration = state.activeSourceNode.buffer?.duration || Infinity;
    return Math.min(positionSec, duration) * 1000;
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
   * Correct minor drift using playbackRate adjustments or hard seeks for large jumps.
   * 
   * @param {number} drift - Positional drift in milliseconds (heardPos - targetPos)
   * @param {number} expectedPosition - Current target position in ms
   */
  correctDrift: (drift, expectedPosition) => {
    const DEAD_ZONE_MS = 30; // 30ms is the standard "inaudible" threshold for non-pro audio
    const HARD_SEEK_THRESHOLD_MS = 500; // Anything over 500ms needs a hard jump

    if (Math.abs(drift) < DEAD_ZONE_MS) {
      // In dead zone - reset to normal speed if needed.
      const state = get();
      if (state.playbackRate !== 1.0) {
        console.log(`[Sync] Drift resolved (${drift.toFixed(0)}ms), resetting playbackRate to 1.0`);
        get().setPlaybackRate(1.0);
      }
      return;
    }

    if (Math.abs(drift) > HARD_SEEK_THRESHOLD_MS) {
      // Large desync detected. Playback rate adjustment won't be enough.
      console.warn(`[Sync] Large drift (${drift.toFixed(0)}ms), performing hard seek to catch up`);
      
      const state = get();
      if (!state.currentAudioUrl) return;

      // Perform a hard seek by rescheduling playback at the expected position immediately
      get().schedulePlayback({
        startTime: epochNow() + get().getEffectiveOffset(), // Start NOW
        position: expectedPosition,
        audioUrl: state.currentAudioUrl,
        volume: state.gainNode?.gain.value || 1.0
      });
      return;
    }

    // Proportional playback rate adjustment:
    // This allows devices to "catch up" or "wait" without audible gaps.
    
    const state = get();
    let targetRate = 1.0;

    if (drift < 0) {
      /**
       * DRIFT < 0: ONE DEVICE IS SLOW (Lagging behind cluster time).
       * We need to speed up slightly (catch up).
       */
      targetRate = 1.015; 
      if (state.playbackRate !== targetRate) {
        console.log(`[Sync] Device is SLOW (${drift.toFixed(0)}ms), speeding up to 1.015`);
      }
    } else {
      /**
       * DRIFT > 0: ONE DEVICE IS FIRST (Ahead of cluster time).
       * We need to slow down slightly (wait for others).
       */
      targetRate = 0.985;
      if (state.playbackRate !== targetRate) {
        console.log(`[Sync] Device is FIRST (${drift.toFixed(0)}ms), slowing down to 0.985`);
      }
    }

    if (state.playbackRate !== targetRate) {
      get().setPlaybackRate(targetRate);
    }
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
