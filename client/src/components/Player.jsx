"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Shuffle,
  Volume2,
  VolumeX,
  Headphones,
} from "lucide-react";
import audioPlayer from "../services/audioPlayerNative";

/**
 * Format time from seconds to MM:SS
 */
const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

/**
 * Slim Player Component - Spotify-like minimal player bar
 * Based on beatsync design
 */
export const Player = ({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isShuffle,
  isRepeat,
  canControl = true,
  canLocalControl = true, // NEW: Allow local pause/play even without global control
  onPlay,
  onPause,
  onNext,
  onPrevious,
  onShuffleToggle,
  onRepeatToggle,
  onSeek,
  onVolumeChange,
  onMuteToggle,
}) => {
  // Local-only pause state - doesn't sync to server
  const [isLocalPaused, setIsLocalPaused] = useState(false);
  
  // Calculate progress percentage
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  
  // Determine effective playing state (considering local pause)
  const effectiveIsPlaying = canControl ? isPlaying : (isPlaying && !isLocalPaused);

  // Handle play/pause
  const handlePlayPause = () => {
    console.log('[Player] Clicked play/pause. currentTrack:', currentTrack?.title, 'canControl:', canControl, 'isPlaying:', isPlaying);
    
    if (!currentTrack) {
      console.log('[Player] No current track, ignoring click');
      return;
    }
    
    if (canControl) {
      // Admin/host: sync pause to all devices
      if (isPlaying) {
        console.log('[Player] Pausing (sync to all)');
        if (onPause) onPause();
        else audioPlayer.pause();
      } else {
        // IMMEDIATE: Start playing locally first for instant feedback
        // This matches YouTube-Player behavior - audio plays immediately
        console.log('[Player] Starting immediate play for track:', currentTrack.title);
        audioPlayer.play({
          id: currentTrack.id,
          title: currentTrack.title,
          audioUrl: currentTrack.url || currentTrack.audioUrl,
          thumbnail: currentTrack.thumbnail,
          durationSeconds: currentTrack.durationSeconds,
        }, currentTime).then(result => {
          console.log('[Player] Immediate play result:', result);
        });
        
        // Then notify server to sync with others
        console.log('[Player] Notifying server');
        if (onPlay) onPlay();
      }
    } else if (canLocalControl) {
      // Regular user: only pause on this device
      if (isLocalPaused) {
        // Resume locally - first sync to current server position
        setIsLocalPaused(false);
        // Seek to where everyone else is (currentTime prop is synced from server)
        audioPlayer.seek(currentTime);
        audioPlayer.resume();
      } else if (isPlaying) {
        // Pause locally only
        setIsLocalPaused(true);
        audioPlayer.pause();
      }
    }
  };
  
  // When server state changes to paused, reset local pause
  useEffect(() => {
    if (!isPlaying) {
      setIsLocalPaused(false);
    }
  }, [isPlaying]);

  // Handle seek
  const handleSeek = (e) => {
    if (!canControl || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const newTime = percentage * duration;
    if (onSeek) onSeek(newTime);
    else audioPlayer.seek(newTime);
  };

  // Handle volume change
  const handleVolumeChange = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    if (onVolumeChange) onVolumeChange(percentage);
    else audioPlayer.setVolume(percentage);
  };

  return (
    <div className="w-full flex justify-center">
      <div className="w-full max-w-[37rem]">
        {/* Controls Row */}
        <div className="flex items-center justify-center gap-4 md:gap-6 mb-2">
          {/* Shuffle */}
          <button
            onClick={() => canControl && onShuffleToggle && onShuffleToggle()}
            disabled={!canControl}
            className={`p-2 rounded-lg transition-all duration-200 hover:scale-105 ${
              isShuffle
                ? "text-[#1ed760]"
                : "text-neutral-400 hover:text-white"
            } ${!canControl && "opacity-50 cursor-not-allowed"}`}
          >
            <div className="relative">
              <Shuffle className={`w-4 h-4 ${isShuffle ? "text-[#1ed760]" : ""}`} />
              {isShuffle && (
                <div className="absolute w-1 h-1 bg-[#1ed760] rounded-full bottom-0 left-1/2 transform -translate-x-1/2 translate-y-2" />
              )}
            </div>
          </button>

          {/* Previous */}
          <button
            onClick={() => canControl && onPrevious && onPrevious()}
            disabled={!canControl}
            className={`p-2 text-neutral-400 hover:text-white transition-all duration-200 hover:scale-105 ${
              !canControl && "opacity-50 cursor-not-allowed"
            }`}
          >
            <SkipBack className="w-6 h-6 md:w-5 md:h-5 fill-current" />
          </button>

          {/* Play/Pause */}
          <button
            onClick={handlePlayPause}
            disabled={!currentTrack || (!canControl && !canLocalControl)}
            className={`bg-white text-black rounded-full p-2.5 md:p-2 hover:scale-105 transition-transform duration-200 focus:outline-none relative ${
              (!currentTrack || (!canControl && !canLocalControl)) && "opacity-50 cursor-not-allowed"
            }`}
            title={canControl ? "Pause/Resume for everyone" : (isLocalPaused ? "Resume locally" : "Pause locally only")}
          >
            {effectiveIsPlaying ? (
              <Pause className="w-5 h-5 md:w-4 md:h-4 fill-current stroke-1" />
            ) : (
              <Play className="w-5 h-5 md:w-4 md:h-4 fill-current ml-0.5" />
            )}
            {/* Show indicator for local-only pause */}
            {!canControl && canLocalControl && isLocalPaused && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#1ed760] rounded-full border-2 border-black" title="Paused locally" />
            )}
          </button>

          {/* Next */}
          <button
            onClick={() => canControl && onNext && onNext()}
            disabled={!canControl}
            className={`p-2 text-neutral-400 hover:text-white transition-all duration-200 hover:scale-105 ${
              !canControl && "opacity-50 cursor-not-allowed"
            }`}
          >
            <SkipForward className="w-6 h-6 md:w-5 md:h-5 fill-current" />
          </button>

          {/* Repeat */}
          <button
            onClick={() => canControl && onRepeatToggle && onRepeatToggle()}
            disabled={!canControl}
            className={`p-2 rounded-lg transition-all duration-200 hover:scale-105 ${
              isRepeat
                ? "text-[#1ed760]"
                : "text-neutral-400 hover:text-white"
            } ${!canControl && "opacity-50 cursor-not-allowed"}`}
          >
            <div className="relative">
              <Repeat className={`w-4 h-4 ${isRepeat ? "text-[#1ed760]" : ""}`} />
              {isRepeat && (
                <div className="absolute w-1 h-1 bg-[#1ed760] rounded-full bottom-0 left-1/2 transform -translate-x-1/2 translate-y-2" />
              )}
            </div>
          </button>
        </div>

        {/* Local-only indicator for non-admins */}
        {!canControl && canLocalControl && isLocalPaused && (
          <div className="flex items-center justify-center gap-1 mt-1 text-xs text-[#1ed760]">
            <Headphones className="w-3 h-3" />
            <span>Paused locally - click play to sync with others</span>
          </div>
        )}

        {/* Progress Bar */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-400 min-w-[2.5rem] text-right select-none">
            {formatTime(currentTime)}
          </span>
          <div
            onClick={canControl ? handleSeek : undefined}
            className={`flex-1 h-1 bg-white/10 rounded-full overflow-hidden group ${
              canControl ? "cursor-pointer" : "cursor-default"
            }`}
          >
            <motion.div
              className="h-full bg-white rounded-full relative group-hover:bg-[#1ed760] transition-colors"
              style={{ width: `${progress}%` }}
              layoutId="progress"
            >
              {canControl && (
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg" />
              )}
            </motion.div>
          </div>
          <span className="text-xs text-neutral-400 min-w-[2.5rem] select-none">
            {formatTime(duration)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default Player;
