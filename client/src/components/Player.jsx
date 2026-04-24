"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Shuffle,
  ListMusic,
  Heart,
  Share2,
  Headphones,
  Crown,
  Users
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
 * Synchronized globally across all users with Permission visibility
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
  roomPermissions = {}, // NEW: Permission object for visibility
  onPlay,
  onPause,
  onNext,
  onPrevious,
  onShuffleToggle,
  onRepeatToggle,
  onSeek,
  onVolumeChange,
}) => {
  
  // Calculate progress percentage
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  
  // Playback state is strictly global
  const effectiveIsPlaying = isPlaying;

  // Handle play/pause (Synchronized)
  const handlePlayPause = () => {
    if (!currentTrack || !canControl) return;
    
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

  // Handle volume change (Global)
  const handleVolumeChange = (e) => {
    const isEveryonePlay = roomPermissions?.playControl === 'everyone';
    if (!canControl && !isEveryonePlay) return; // Permission Guard

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    
    if (onVolumeChange) onVolumeChange(percentage);
    else audioPlayer.setVolume(percentage);
  };

  const isEveryonePlay = roomPermissions.playControl === 'everyone';

  return (
    <div className="w-full flex flex-col items-center">
        {/* Permission Badge - Always Visible */}
         <div className="flex items-center gap-1.5 mb-2 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 shrink-0">
            {isEveryonePlay ? (
                <>
                    <Users size={11} className="text-[#ef4444] font-bold" />
                    <span className="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-[#ef4444]">Open Control: Everyone</span>
                </>
            ) : (
                <>
                    <Crown size={11} className="text-amber-500" />
                    <span className="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-amber-500">Host Control Only</span>
                </>
            )}
        </div>

      <div className="w-full max-w-[37rem] px-2">
        {/* Controls Row */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 md:gap-6 mb-2">
          {/* Shuffle */}
          <button
            onClick={() => onShuffleToggle && onShuffleToggle()}
            disabled={!canControl && !isEveryonePlay}
            className={`p-3 md:p-2 rounded-lg transition-all duration-200 hover:scale-105 ${
              isShuffle
                ? "text-[#ef4444]"
                : "text-neutral-400 hover:text-white"
            } ${(!canControl && !isEveryonePlay) && "opacity-30 cursor-not-allowed"}`}
            title="Suffle (Global)"
          >
            <div className="relative">
              <Shuffle className={`w-4 h-4 ${isShuffle ? "text-[#ef4444]" : ""}`} />
              {isShuffle && (
                <div className="absolute w-1 h-1 bg-[#ef4444] rounded-full bottom-0 left-1/2 transform -translate-x-1/2 translate-y-2" />
              )}
            </div>
          </button>

          {/* Previous */}
          <button
            onClick={() => onPrevious && onPrevious()}
            disabled={!canControl && !isEveryonePlay}
            className={`p-3 md:p-2 text-neutral-400 hover:text-white transition-all duration-200 hover:scale-105 ${
              (!canControl && !isEveryonePlay) && "opacity-30 cursor-not-allowed"
            }`}
            title="Previous (Global)"
          >
            <SkipBack className="w-6 h-6 md:w-5 md:h-5 fill-current" />
          </button>

          {/* Play/Pause */}
          <button
            onClick={handlePlayPause}
            disabled={!currentTrack || (!canControl && roomPermissions.pauseControl !== 'everyone')}
            className={`bg-white text-black rounded-full p-3.5 md:p-2 hover:scale-105 transition-transform duration-200 focus:outline-none relative shadow-lg ${
              (!currentTrack || (!canControl && roomPermissions.pauseControl !== 'everyone')) && "opacity-50 cursor-not-allowed"
            }`}
            title="Play/Pause (Global Sync)"
          >
            {effectiveIsPlaying ? (
              <Pause className="w-5 h-5 md:w-4 md:h-4 fill-current stroke-1" />
            ) : (
              <Play className="w-5 h-5 md:w-4 md:h-4 fill-current ml-0.5" />
            )}
          </button>

          {/* Next */}
          <button
            onClick={() => onNext && onNext()}
            disabled={!canControl && !isEveryonePlay}
            className={`p-3 md:p-2 text-neutral-400 hover:text-white transition-all duration-200 hover:scale-105 ${
              (!canControl && !isEveryonePlay) && "opacity-30 cursor-not-allowed"
            }`}
             title="Next (Global)"
          >
            <SkipForward className="w-6 h-6 md:w-5 md:h-5 fill-current" />
          </button>

          {/* Repeat */}
          <button
            onClick={() => onRepeatToggle && onRepeatToggle()}
            disabled={!canControl && !isEveryonePlay}
            className={`p-3 md:p-2 rounded-lg transition-all duration-200 hover:scale-105 ${
              isRepeat
                ? "text-[#ef4444]"
                : "text-neutral-400 hover:text-white"
            } ${(!canControl && !isEveryonePlay) && "opacity-30 cursor-not-allowed"}`}
            title="Repeat/Loop (Global)"
          >
            <div className="relative">
              <Repeat className={`w-4 h-4 ${isRepeat ? "text-[#ef4444]" : ""}`} />
              {isRepeat && (
                <div className="absolute w-1 h-1 bg-[#ef4444] rounded-full bottom-0 left-1/2 transform -translate-x-1/2 translate-y-2" />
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
            onClick={canControl ? handleSeek : undefined}
            className={`flex-1 h-1.5 md:h-1 bg-white/10 rounded-full overflow-hidden group relative ${
              canControl ? "cursor-pointer" : "cursor-default"
            }`}
          >
            <div className="absolute -inset-y-3 inset-x-0 z-0 md:hidden" /> {/* Mobile touch hit area expansion */}
            <motion.div
              className="h-full bg-white rounded-full relative group-hover:bg-[#ef4444] transition-colors"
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
