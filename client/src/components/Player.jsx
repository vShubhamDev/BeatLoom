"use client";

import React from "react";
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
} from "lucide-react";
import audioPlayer from "../services/audioPlayer";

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
  // Calculate progress percentage
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Handle play/pause
  const handlePlayPause = () => {
    if (!canControl) return;
    if (isPlaying) {
      if (onPause) onPause();
      else audioPlayer.pause();
    } else {
      if (onPlay) onPlay();
      else audioPlayer.resume();
    }
  };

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
            disabled={!canControl || !currentTrack}
            className={`bg-white text-black rounded-full p-2.5 md:p-2 hover:scale-105 transition-transform duration-200 focus:outline-none ${
              (!canControl || !currentTrack) && "opacity-50 cursor-not-allowed"
            }`}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 md:w-4 md:h-4 fill-current stroke-1" />
            ) : (
              <Play className="w-5 h-5 md:w-4 md:h-4 fill-current ml-0.5" />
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

        {/* Progress Bar */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-400 min-w-[2.5rem] text-right select-none">
            {formatTime(currentTime)}
          </span>
          <div
            onClick={handleSeek}
            className={`flex-1 h-1 bg-white/10 rounded-full cursor-pointer overflow-hidden group ${
              !canControl && "cursor-not-allowed"
            }`}
          >
            <motion.div
              className="h-full bg-white rounded-full relative group-hover:bg-[#1ed760] transition-colors"
              style={{ width: `${progress}%` }}
              layoutId="progress"
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg" />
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
