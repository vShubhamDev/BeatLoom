/**
 * WebAudioEngine Component
 *
 * High-precision audio playback using Web Audio API.
 * - Uses AudioBufferSourceNode for sample-accurate scheduling
 * - Integrates with NTP sync for coordinated multi-device playback
 * - Supports drift monitoring and correction
 * - Handles YouTube audio via native <audio> element fallback
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { useSyncStore } from "../lib/syncStore";
import { resumeAudioContext } from "../lib/audioContextManager";
import { getApiUrl } from "../lib/config";

// Drift correction constants
const DRIFT_CHECK_INTERVAL_MS = 1000;

export function WebAudioEngine({
  playbackState,
  globalVolume = 1.0,
  onDriftUpdate,
  onAutoplayBlocked,
  hasInteracted,
  pendingAudioSource,   // YouTube URL to pre-load before play command arrives
  onYouTubeReady,       // Called when loaded — sends deferred ACK to server
}) {
  const nativeAudioRef = useRef(null);
  const [hasMounted, setHasMounted] = useState(false);
  const driftCheckRef = useRef(null);

  // Sync store hooks
  const schedulePlayback = useSyncStore((state) => state.schedulePlayback);
  const stopPlayback     = useSyncStore((state) => state.stopPlayback);
  const getCurrentPosition = useSyncStore((state) => state.getCurrentPosition);
  const setVolume        = useSyncStore((state) => state.setVolume);
  const calculateDrift   = useSyncStore((state) => state.calculateDrift);
  const correctDrift     = useSyncStore((state) => state.correctDrift);
  const getEffectiveOffset = useSyncStore((state) => state.getEffectiveOffset);
  const isPlaying        = useSyncStore((state) => state.isPlaying);
  const activeSourceNode = useSyncStore((state) => state.activeSourceNode);

  useEffect(() => {
    setHasMounted(true);
    return () => {
      if (driftCheckRef.current) clearInterval(driftCheckRef.current);
    };
  }, []);

  // Detect YouTube URLs (active or pending pre-load)
  const isYoutube =
    playbackState.audioSource &&
    (playbackState.audioSource.includes("youtube.com") ||
      playbackState.audioSource.includes("youtu.be"));

  const isPendingYoutube =
    pendingAudioSource &&
    (pendingAudioSource.includes("youtube.com") ||
      pendingAudioSource.includes("youtu.be")) &&
    !isYoutube;

  // Detect if audio source is a local /uploads/ file
  const isLocalFile =
    playbackState.audioSource &&
    playbackState.audioSource.startsWith("/uploads/");

  // Use WebAudio for local files; standard HTML5 Audio for YouTube URLs
  const useWebAudio = (!isYoutube && !isPendingYoutube || isLocalFile) && !playbackState.isDownloading;

  const audioSourceUrl = isYoutube 
    ? `${getApiUrl()}/api/audio?url=${encodeURIComponent(playbackState.audioSource)}`
    : playbackState.audioSource;

  const pendingSourceUrl = isPendingYoutube
    ? `${getApiUrl()}/api/audio?url=${encodeURIComponent(pendingAudioSource)}`
    : pendingAudioSource;

  const effectiveAudioUrl = audioSourceUrl || pendingSourceUrl;

  // Set the src on the HTML5 audio element
  useEffect(() => {
    if (nativeAudioRef.current && effectiveAudioUrl && !useWebAudio) {
      const el = nativeAudioRef.current;
      if (!el.src.endsWith(effectiveAudioUrl) && el.getAttribute("src") !== effectiveAudioUrl) {
        el.src = effectiveAudioUrl;
      }
    }
  }, [effectiveAudioUrl, useWebAudio]);

  // ═══════════════════════════════════════════════════════════════════════
  // Web Audio API Playback (local files + downloaded YouTube)
  // ═══════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (!hasMounted || !useWebAudio) return;
    if (!playbackState.audioSource) return;

    const handlePlayback = async () => {
      if (playbackState.type === "playing") {
        try {
          const isRunning = await resumeAudioContext();
          if (!isRunning) {
            console.warn("[WebAudio] Autoplay blocked (AudioContext suspended)");
            onAutoplayBlocked?.(true);
          }
          await schedulePlayback({
            startTime: playbackState.serverTimeToExecute,
            position: playbackState.trackPositionSeconds * 1000,
            audioUrl: playbackState.audioSource,
            volume: globalVolume,
          });
        } catch (err) {
          console.error("[WebAudio] Playback scheduling error:", err);
          if (err.name === "NotAllowedError") onAutoplayBlocked?.(true);
        }
      } else if (playbackState.type === "paused") {
        stopPlayback();
      }
    };

    handlePlayback();
  }, [
    playbackState.type,
    playbackState.audioSource,
    playbackState.serverTimeToExecute,
    playbackState.trackPositionSeconds,
    globalVolume,
    useWebAudio,
    hasMounted,
    schedulePlayback,
    stopPlayback,
  ]);

  // Volume changes
  useEffect(() => {
    if (useWebAudio) setVolume(globalVolume);
  }, [globalVolume, useWebAudio, setVolume]);

  // ═══════════════════════════════════════════════════════════════════════
  // Drift Monitoring (only for WebAudio local files)
  // ═══════════════════════════════════════════════════════════════════════
  const checkDrift = useCallback(() => {
    if (!activeSourceNode || !playbackState.serverTimeToExecute || !useWebAudio) return;

    const effectiveOffset  = getEffectiveOffset();
    const serverNow        = epochNow() + effectiveOffset;
    const expectedPosition = Math.max(
      0,
      serverNow - playbackState.serverTimeToExecute + playbackState.trackPositionSeconds * 1000
    );

    const actualPosition = getCurrentPosition();
    const outputLatencyMs = audioContextManager.getFilteredOutputLatencyMs();
    
    // The "heard" position is actual buffer position minus output latency.
    // This is the most accurate estimation of what the user is actually hearing.
    const heardPosition = actualPosition - outputLatencyMs;
    const drift = heardPosition - expectedPosition;

    /**
     * DRIFT STATUS EXPLANATION (Requirement):
     * - If drift > 0: heardPosition > expectedPosition. 
     *   ONE DEVICE IS FIRST (Ahead of the group).
     * - If drift < 0: heardPosition < expectedPosition. 
     *   ONE DEVICE IS SLOW (Lagging behind the group).
     */

    onDriftUpdate?.({ drift, expectedPosition });

    // delegate correction logic to the store
    correctDrift(drift, expectedPosition);
  }, [
    activeSourceNode,
    playbackState,
    useWebAudio,
    getEffectiveOffset,
    calculateDrift,
    correctDrift,
    schedulePlayback,
    globalVolume,
    onDriftUpdate,
  ]);

  useEffect(() => {
    if (!isPlaying || !useWebAudio) {
      if (driftCheckRef.current) {
        clearInterval(driftCheckRef.current);
        driftCheckRef.current = null;
      }
      return;
    }
    driftCheckRef.current = setInterval(checkDrift, DRIFT_CHECK_INTERVAL_MS);
    return () => {
      if (driftCheckRef.current) {
        clearInterval(driftCheckRef.current);
        driftCheckRef.current = null;
      }
    };
  }, [isPlaying, useWebAudio, checkDrift]);

  // ═══════════════════════════════════════════════════════════════════════
  // Native HTML5 Audio Playback (for YouTube streams & bypass)
  // ═══════════════════════════════════════════════════════════════════════
  // CHANGE: Fixed audio playback not starting - ensures audio is ready before playing
  useEffect(() => {
    if (!hasMounted || useWebAudio || !nativeAudioRef.current) return;

    const audio = nativeAudioRef.current;
    audio.volume = Math.max(0, Math.min(1, globalVolume));

    if (playbackState.type === "playing") {
      const effectiveOffset   = getEffectiveOffset();
      // Convert server time to local time: local = server - offset
      const now = epochNow();
      const executeTimeLocal  = (playbackState.serverTimeToExecute || now) - effectiveOffset;
      const delayMs           = executeTimeLocal - now;

      // CHANGE: Helper to play when audio is ready (handles readyState)
      const playWhenReady = (targetTime) => {
        const doPlay = () => {
          // Check if audio is ready to seek (HAVE_METADATA = 1, HAVE_CURRENT_DATA = 2, etc.)
          if (audio.readyState >= 1) {
            audio.currentTime = targetTime;
            audio.play().catch(err => {
              console.warn("[WebAudio] HTML5 Autoplay blocked:", err);
              onAutoplayBlocked?.(true);
            });
          } else {
            // Wait for loadedmetadata event before seeking
            const onReady = () => {
              audio.currentTime = targetTime;
              audio.play().catch(err => {
                console.warn("[WebAudio] HTML5 Autoplay blocked:", err);
                onAutoplayBlocked?.(true);
              });
              audio.removeEventListener('loadedmetadata', onReady);
            };
            audio.addEventListener('loadedmetadata', onReady);
            // Fallback: try anyway after a short delay
            setTimeout(() => audio.removeEventListener('loadedmetadata', onReady), 2000);
          }
        };
        return doPlay;
      };

      // CHANGE: Schedule playback accounting for audio readiness
      const playWithOffset = playWhenReady(playbackState.trackPositionSeconds || 0);

      if (delayMs > 0) {
        const t = setTimeout(playWithOffset, delayMs);
        return () => clearTimeout(t);
      } else {
        const lateSeconds = Math.abs(delayMs) / 1000;
        const playLate = playWhenReady((playbackState.trackPositionSeconds || 0) + lateSeconds);
        playLate();
      }
    } else if (playbackState.type === "paused") {
      audio.pause();
      // CHANGE: Only seek if audio is ready (has metadata)
      if (playbackState.trackPositionSeconds !== undefined && audio.readyState >= 1) {
        audio.currentTime = playbackState.trackPositionSeconds;
      }
    }
  }, [playbackState, globalVolume, useWebAudio, hasMounted, getEffectiveOffset, hasInteracted]);

  if (!hasMounted) return null;

  return (
    <div style={{ 
      position: "absolute", 
      top: "-9999px", 
      left: "-9999px", 
      width: "1px", 
      height: "1px", 
      overflow: "hidden", 
      opacity: 0,
      pointerEvents: "none"
    }}>
      {!useWebAudio && effectiveAudioUrl && (
        <audio 
          ref={nativeAudioRef} 
          preload="auto" 
          onCanPlayThrough={() => onYouTubeReady?.()} 
        />
      )}
    </div>
  );
}
