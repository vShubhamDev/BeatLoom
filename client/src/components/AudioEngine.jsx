import { useEffect, useRef, useState } from "react";

export function AudioEngine({ playbackState, globalVolume, ntpStats }) {
  const audioRef = useRef(null);
  
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const isYoutube = playbackState.audioSource && (playbackState.audioSource.includes("youtube.com") || playbackState.audioSource.includes("youtu.be"));
  
  const audioSourceUrl = isYoutube 
    ? `/api/audio?url=${encodeURIComponent(playbackState.audioSource)}`
    : playbackState.audioSource;

  // Handle HTML5 Audio
  useEffect(() => {
    if (!hasMounted) return;
    if (!audioRef.current) return;

    const audio = audioRef.current;
    
    audio.volume = globalVolume;

    if (playbackState.type === "playing" && audioSourceUrl) {
      if (!audio.src.endsWith(audioSourceUrl) && audio.getAttribute("src") !== audioSourceUrl) {
        audio.src = audioSourceUrl;
      }
      
      const executeTimeLocal = (playbackState.serverTimeToExecute || Date.now()) - (ntpStats?.offset || 0);
      const delayMs = executeTimeLocal - Date.now();
      
      const playWithOffset = () => {
        audio.currentTime = playbackState.trackPositionSeconds || 0;
        audio.play().catch(err => console.warn("Audio playback error:", err));
      };

      if (delayMs > 0) {
        const timeout = setTimeout(playWithOffset, delayMs);
        return () => clearTimeout(timeout);
      } else {
        const lateSeconds = Math.abs(delayMs) / 1000;
        audio.currentTime = (playbackState.trackPositionSeconds || 0) + lateSeconds;
        audio.play().catch(err => console.warn("Audio playback error:", err));
      }
    } else if (playbackState.type === "paused") {
      audio.pause();
      if (playbackState.trackPositionSeconds !== undefined && audio.src) {
        audio.currentTime = playbackState.trackPositionSeconds;
      }
    }
  }, [playbackState, globalVolume, audioSourceUrl, hasMounted, ntpStats?.offset]);

  // Hydration Guard
  if (!hasMounted) return null;

  return (
      <div 
        style={{ 
            position: "absolute", 
            width: 0, 
            height: 0, 
            overflow: "hidden", 
            visibility: "hidden", 
            pointerEvents: "none" 
        }}
      >
         <audio ref={audioRef} preload="auto" />
      </div>
  );
}
