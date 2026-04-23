import { performance } from 'perf_hooks';

/**
 * What: Core calculations for audio sync, drift and positioning.
 * Why: To keep logic clean and shared across different playback and sync handlers.
 */

// BeatLoom Ref: High-precision epoch now (bridged to system clock)
export const epochNow = () => performance.timeOrigin + performance.now();

// BeatLoom Ref: High-precision drift calculation
export const calculateDrift = (currentPos, expectedPos) => {
  return currentPos - expectedPos;
};

// BeatLoom Ref: Determine if the drift is soft (needs playback rate adjustment) 
// or hard (needs a seek)
export const getCorrectionStrategy = (drift, thresholds) => {
  const absDrift = Math.abs(drift);

  if (absDrift > thresholds.HARD || absDrift > 500) {
    return { type: "hard_seek" };
  }

  if (absDrift > thresholds.SOFT) {
    return { type: "playback_rate" };
  }

  return { type: "none" };
};

// BeatLoom Ref: Playback position interpolation
export const calculateCurrentPosition = (isPlaying, startTime, basePosition) => {
  if (!isPlaying || !startTime) return basePosition;
  const elapsed = epochNow() - startTime;
  return basePosition + (elapsed > 0 ? elapsed : 0);
};

