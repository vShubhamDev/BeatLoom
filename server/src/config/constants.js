/**
 * What: Global configuration and constants for the audio sync project.
 * Why: To centralize magic numbers and timing settings (like thresholds and buffer sizes).
 */

export const SYNC_CONSTANTS = {
  // Beatsync Ref: Fixed buffer for play commands (default)
  DEFAULT_BUFFER_MS: 1000,
  
  // Beatsync Ref: Drift correction thresholds (in ms)
  SOFT_DRIFT: 30,      // Below 30ms is fine (DEAD_ZONE)
  HARD_DRIFT: 200,     // Above 200ms needs a hard seek
  
  // High precision thresholds
  DEAD_ZONE_MS: 20,    // No correction if under 20ms drift
  
  // Beatsync Ref: Playback rate adjustments for soft correction
  MAX_RATE: 1.05,
  MIN_RATE: 0.95
};

export const NTP_CONSTANTS = {
  // Beatsync Ref: NTP poll intervals
  POLL_INTERVAL: 5000,
  TIMEOUT: 3000
};

export const ROOM_CONSTANTS = {
  MAX_USERS: 50,
  DISCONNECT_CLEANUP_DELAY: 5000
};
