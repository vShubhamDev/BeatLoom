/**
 * NTP Synchronization Utilities
 * 
 * Implements coded probe pair NTP synchronization for high-precision
 * clock offset estimation between client and server.
 * 
 * Based on beatsync reference implementation:
 * - Sends probe pairs with known inter-departure gap
 * - Validates server inter-arrival gap matches (filters queuing delays)
 * - Uses min-RTT selection for offset estimation (RFC 5905 §10)
 */

// NTP Constants
export const NTP_CONSTANTS = {
  MAX_MEASUREMENTS: 8,           // Keep last N measurements
  INITIAL_INTERVAL_MS: 500,      // Fast sync on connect
  STEADY_STATE_INTERVAL_MS: 5000, // Slow poll after synced
  RESPONSE_TIMEOUT_MS: 10000,    // Mark connection stale
  PROBE_GAP_MS: 50,              // Gap between probe pair
  PROBE_GAP_TOLERANCE_MS: 15,    // Acceptable gap drift
};

/**
 * @typedef {Object} NTPMeasurement
 * @property {number} t0 - Client send time
 * @property {number} t1 - Server receive time  
 * @property {number} t2 - Server send time
 * @property {number} t3 - Client receive time
 * @property {number} roundTripDelay - RTT in ms
 * @property {number} clockOffset - Estimated offset in ms
 */

// Probe pair state
let probeGroupCounter = 0;
let pendingFirstProbe = null;
let pendingFirstProbeGroupId = null;
let pureCount = 0;
let impureCount = 0;

/**
 * Reset probe state (call on connection reset)
 */
export const resetProbeState = () => {
  probeGroupCounter = 0;
  pendingFirstProbe = null;
  pendingFirstProbeGroupId = null;
  pureCount = 0;
  impureCount = 0;
};

/**
 * Get probe pair stats for debugging
 */
export const getProbeStats = () => ({
  totalPairs: pureCount + impureCount,
  pureCount,
  impureCount,
  totalSent: probeGroupCounter,
});

/**
 * Get current time (epoch milliseconds)
 * Uses performance.now() and timeOrigin for sub-millisecond precision
 * matching the high-precision implementation in BeatSync.
 */
export const epochNow = () => {
  if (typeof performance !== 'undefined' && performance.now && performance.timeOrigin) {
    return performance.timeOrigin + performance.now();
  }
  return Date.now();
};

/**
 * Send a coded probe pair (Huygens technique)
 * Two NTP requests sent with a known inter-departure gap.
 * 
 * @param {Object} params
 * @param {Object} params.socket - Socket.IO socket instance
 * @param {number} [params.currentRTT] - Current RTT estimate
 * @param {number} [params.nudgeMs] - Manual nudge offset
 */
export const sendProbePair = ({ socket, currentRTT, nudgeMs }) => {
  if (!socket?.connected) {
    console.warn('[NTP] Cannot send probe pair: socket not connected');
    return;
  }

  const probeGroupId = probeGroupCounter++;

  // First probe - sent immediately
  socket.emit('ntp_request', {
    t0: epochNow(),
    clientRTT: currentRTT,
    clientNudgeMs: nudgeMs,
    probeGroupId,
    probeGroupIndex: 0,
  });

  // Second probe - sent after PROBE_GAP_MS
  setTimeout(() => {
    if (!socket?.connected) return;
    socket.emit('ntp_request', {
      t0: epochNow(),
      clientRTT: currentRTT,
      clientNudgeMs: nudgeMs,
      probeGroupId,
      probeGroupIndex: 1,
    });
  }, NTP_CONSTANTS.PROBE_GAP_MS);
};

/**
 * Process NTP response and create measurement
 * 
 * @param {Object} response - Server NTP response
 * @param {number} response.t0 - Original client send time
 * @param {number} response.t1 - Server receive time
 * @param {number} response.t2 - Server send time
 * @returns {NTPMeasurement}
 */
export const createMeasurement = (response) => {
  const t3 = epochNow();
  const { t0, t1, t2 } = response;

  // RFC 5905 calculations
  const roundTripDelay = (t3 - t0) - (t2 - t1) || 0;
  const clockOffset = ((t1 - t0) + (t2 - t3)) / 2;

  return {
    t0,
    t1,
    t2,
    t3,
    roundTripDelay,
    clockOffset,
  };
};

/**
 * Validate probe pair and return best measurement
 * 
 * Buffers first probe, validates when second arrives.
 * Returns null if waiting, impure, or group mismatch.
 * 
 * @param {Object} params
 * @param {NTPMeasurement} params.measurement
 * @param {number} params.probeGroupId
 * @param {number} params.probeGroupIndex
 * @returns {NTPMeasurement|null}
 */
export const validateProbePair = ({ measurement, probeGroupId, probeGroupIndex }) => {
  if (probeGroupIndex === 0) {
    pendingFirstProbe = measurement;
    pendingFirstProbeGroupId = probeGroupId;
    return null;
  }

  // probeGroupIndex === 1: try to complete the pair
  const first = pendingFirstProbe;
  const firstGroupId = pendingFirstProbeGroupId;

  if (!first || firstGroupId !== probeGroupId) {
    return null;
  }

  // Clear pending state
  pendingFirstProbe = null;
  pendingFirstProbeGroupId = null;

  // Validate gap purity
  const clientGap = measurement.t0 - first.t0;
  const serverGap = measurement.t1 - first.t1;
  const gapDrift = Math.abs(serverGap - clientGap);
  const isPure = gapDrift <= NTP_CONSTANTS.PROBE_GAP_TOLERANCE_MS;

  if (isPure) {
    pureCount++;
  } else {
    impureCount++;
  }

  const total = pureCount + impureCount;
  const pureRate = total > 0 ? ((pureCount / total) * 100).toFixed(0) : '0';

  if (!isPure) {
    console.log(
      `[NTP] IMPURE #${probeGroupId} | clientGap=${clientGap.toFixed(1)}ms serverGap=${serverGap.toFixed(1)}ms drift=${gapDrift.toFixed(1)}ms | pure: ${pureCount}/${total} (${pureRate}%)`
    );
    return null;
  }

  // Return probe with lowest RTT (least queuing contamination)
  const best = first.roundTripDelay <= measurement.roundTripDelay ? first : measurement;

  console.log(
    `[NTP] PURE #${probeGroupId} | bestRTT=${best.roundTripDelay.toFixed(1)}ms offset=${best.clockOffset.toFixed(1)}ms | pure: ${pureCount}/${total} (${pureRate}%)`
  );

  return best;
};

/**
 * Calculate offset estimate from measurements using min-RTT selection
 * 
 * Queuing delays can only ADD to RTT, never subtract. So the lowest-RTT
 * measurement is closest to true propagation delay, and its offset
 * has the least asymmetric queuing contamination.
 * 
 * @param {NTPMeasurement[]} measurements
 * @returns {{ offsetEstimate: number, roundTripEstimate: number }}
 */
export const calculateOffsetEstimate = (measurements) => {
  if (measurements.length === 0) {
    return { offsetEstimate: 0, roundTripEstimate: 0 };
  }

  let minRTT = Infinity;
  let bestOffset = 0;
  
  for (const m of measurements) {
    if (m.roundTripDelay < minRTT) {
      minRTT = m.roundTripDelay;
      bestOffset = m.clockOffset;
    }
  }

  const totalRTT = measurements.reduce((sum, m) => sum + m.roundTripDelay, 0);
  const avgRTT = totalRTT / measurements.length;

  return {
    offsetEstimate: bestOffset,
    roundTripEstimate: avgRTT,
  };
};

/**
 * Calculate wait time in milliseconds until target server time
 * 
 * @param {number} targetServerTime - Target server timestamp
 * @param {number} clockOffset - Estimated clock offset
 * @returns {number} Wait time in ms (0 if already passed)
 */
export const calculateWaitTimeMs = (targetServerTime, clockOffset) => {
  const estimatedServerNow = epochNow() + clockOffset;
  return Math.max(0, targetServerTime - estimatedServerNow);
};

/**
 * Get estimated current server time
 * 
 * @param {number} clockOffset - Estimated clock offset
 * @returns {number} Estimated server timestamp
 */
export const getServerNow = (clockOffset) => {
  return epochNow() + clockOffset;
};
