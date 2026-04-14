"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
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
  Maximize2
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
 * Audio Player Component
 * Full-featured music player with Howler.js
 * @param {Object} props
 * @param {Object} props.currentTrack - Currently playing track
 * @param {Array} props.queue - Queue of tracks
 * @param {number} props.currentIndex - Current track index in queue
 * @param {Function} props.onNext - Callback for next track
 * @param {Function} props.onPrevious - Callback for previous track
 * @param {Function} props.onTrackEnd - Callback when track ends
 * @param {boolean} props.compact - Compact mode for small spaces
 */
export const AudioPlayer = ({
  currentTrack,
  queue = [],
  currentIndex = 0,
  onNext,
  onPrevious,
  onTrackEnd,
  onPlay,    // CHANGE: Added for sync
  onPause,   // CHANGE: Added for sync
  compact = false
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [buffering, setBuffering] = useState(false);
  
  const progressRef = useRef(null);
  const volumeSliderRef = useRef(null);

  // Setup audio player callbacks
  useEffect(() => {
    audioPlayer.onPlay = (track) => {
      setIsPlaying(true);
      setBuffering(false);
    };

    audioPlayer.onPause = () => {
      setIsPlaying(false);
    };

    audioPlayer.onEnd = () => {
      setIsPlaying(false);
      if (onTrackEnd) onTrackEnd();
    };

    audioPlayer.onProgress = ({ currentTime, duration }) => {
      setCurrentTime(currentTime);
      setDuration(duration);
    };

    audioPlayer.onLoad = () => {
      setBuffering(false);
    };

    audioPlayer.onError = (type) => {
      setBuffering(false);
      console.error(`[AudioPlayer] ${type} error`);
    };

    return () => {
      audioPlayer.onPlay = null;
      audioPlayer.onPause = null;
      audioPlayer.onEnd = null;
      audioPlayer.onProgress = null;
      audioPlayer.onLoad = null;
      audioPlayer.onError = null;
    };
  }, [onTrackEnd]);

  // Handle play/pause toggle
  // CHANGE: Enhanced to support Local Pause behavior (User A pauses only for themselves)
  const handlePlayPause = useCallback((e) => {
    if (!currentTrack) return;

    // Check for global sync override (Shift+Click)
    const isGlobalShift = e?.shiftKey;

    if (isGlobalShift) {
      if (isPlaying) {
        if (onPause) onPause();
        else audioPlayer.pause();
      } else {
        if (onPlay) onPlay();
        else audioPlayer.resume();
      }
      return;
    }

    // Default Local Pause logic
    if (isLocalPaused) {
      // User resumes: Sync to live position
      setIsLocalPaused(false);
      audioPlayer.seek(syncTime);
      audioPlayer.resume();
    } else if (isPlaying) {
      // User pauses: Local only
      setIsLocalPaused(true);
      audioPlayer.pause();
    } else {
      // Room is paused, try to play globally
      if (onPlay) onPlay();
      else audioPlayer.resume();
    }
  }, [isPlaying, isLocalPaused, currentTrack, onPlay, onPause, syncTime]);

  const effectiveIsPlaying = (isPlaying && !isLocalPaused);

  // Handle seek
  const handleSeek = useCallback((e) => {
    if (!duration) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const newTime = percentage * duration;
    
    audioPlayer.seek(newTime);
    setCurrentTime(newTime);
  }, [duration]);

  // Handle volume change
  const handleVolumeChange = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    
    setVolume(percentage);
    audioPlayer.setVolume(percentage);
    setIsMuted(percentage === 0);
  }, []);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (isMuted) {
      setIsMuted(false);
      audioPlayer.setVolume(volume || 1);
    } else {
      setIsMuted(true);
      audioPlayer.setVolume(0);
    }
  }, [isMuted, volume]);

  // Handle next
  const handleNext = useCallback(() => {
    if (onNext) onNext();
  }, [onNext]);

  // Handle previous
  const handlePrevious = useCallback(() => {
    if (onPrevious) onPrevious();
  }, [onPrevious]);

  // Progress percentage
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (!currentTrack) {
    return (
      <div className="flex items-center justify-center h-24 bg-[#1a1a1e] rounded-xl border border-white/5">
        <p className="text-white/40 text-sm">Select a track to play</p>
      </div>
    );
  }

  // Compact mode for small sidebar
  if (compact) {
    return (
      <div className="bg-[#1a1a1e] rounded-xl border border-white/5 p-3">
        {/* Track Info */}
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-lg bg-white/10 overflow-hidden shrink-0">
            {currentTrack.thumbnail ? (
              <img
                src={currentTrack.thumbnail}
                alt={currentTrack.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ListMusic className="w-5 h-5 text-white/30" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium text-white truncate">
              {currentTrack.title}
            </h4>
            <p className="text-xs text-white/50 truncate">
              {currentTrack.artist}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={handlePrevious}
            className="p-2 text-white/60 hover:text-white transition-colors"
          >
            <SkipBack className="w-5 h-5" />
          </button>
          
          <button
            onClick={handlePlayPause}
            className="w-10 h-10 rounded-full bg-[#1ed760] flex items-center justify-center text-black hover:scale-105 transition-transform"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5" fill="currentColor" />
            ) : (
              <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
            )}
          </button>
          
          <button
            onClick={handleNext}
            className="p-2 text-white/60 hover:text-white transition-colors"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        {/* Progress */}
        <div className="mt-3">
          <div
            ref={progressRef}
            onClick={handleSeek}
            className="h-1 bg-white/10 rounded-full cursor-pointer overflow-hidden"
          >
            <motion.div
              className="h-full bg-[#1ed760] rounded-full"
              style={{ width: `${progress}%` }}
              layoutId="progress"
            />
          </div>
          <div className="flex justify-between mt-1 text-[10px] text-white/40">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    );
  }

  // Full player mode
  return (
    <div className="bg-[#1a1a1e] rounded-2xl border border-white/5 p-4 md:p-6">
      <div className="flex flex-col md:flex-row gap-4 md:gap-6">
        {/* Album Art */}
        <div className="w-full md:w-48 shrink-0">
          <div className="aspect-square rounded-xl bg-white/10 overflow-hidden">
            {currentTrack.thumbnail ? (
              <img
                src={currentTrack.thumbnail}
                alt={currentTrack.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1ed760]/20 to-transparent">
                <ListMusic className="w-16 h-16 text-white/20" />
              </div>
            )}
          </div>
        </div>

        {/* Track Info & Controls */}
        <div className="flex-1 flex flex-col">
          {/* Track Info */}
          <div className="mb-4">
            <h2 className="text-xl md:text-2xl font-bold text-white mb-1">
              {currentTrack.title}
            </h2>
            <p className="text-white/60 text-base md:text-lg">
              {currentTrack.artist}
            </p>
            {currentTrack.album && (
              <p className="text-white/40 text-sm mt-1">
                {currentTrack.album}
              </p>
            )}
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div
              ref={progressRef}
              onClick={handleSeek}
              className="h-2 bg-white/10 rounded-full cursor-pointer overflow-hidden group"
            >
              <motion.div
                className="h-full bg-[#1ed760] rounded-full relative"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg" />
              </motion.div>
            </div>
            <div className="flex justify-between mt-2 text-xs text-white/40">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Main Controls */}
          <div className="flex items-center justify-center gap-4 md:gap-6 mb-4">
            {/* Shuffle */}
            <button
              onClick={() => setIsShuffle(!isShuffle)}
              className={`p-2 rounded-lg transition-colors ${
                isShuffle ? "text-[#1ed760] bg-[#1ed760]/10" : "text-white/60 hover:text-white"
              }`}
            >
              <Shuffle className="w-5 h-5" />
            </button>

            {/* Previous */}
            <button
              onClick={handlePrevious}
              className="p-2 text-white hover:text-white/80 transition-colors"
            >
              <SkipBack className="w-7 h-7" />
            </button>

            {/* Play/Pause */}
            <button
              onClick={handlePlayPause}
              disabled={buffering}
              className="w-14 h-14 rounded-full bg-[#1ed760] flex items-center justify-center text-black hover:scale-105 active:scale-95 transition-transform disabled:opacity-50"
            >
              {buffering ? (
                <div className="w-6 h-6 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : effectiveIsPlaying ? (
                <Pause className="w-7 h-7" fill="currentColor" />
              ) : (
                <Play className="w-7 h-7 ml-0.5" fill="currentColor" />
              )}
            </button>

            {/* Next */}
            <button
              onClick={handleNext}
              className="p-2 text-white hover:text-white/80 transition-colors"
            >
              <SkipForward className="w-7 h-7" />
            </button>

            {/* Repeat */}
            <button
              onClick={() => setIsRepeat(!isRepeat)}
              className={`p-2 rounded-lg transition-colors ${
                isRepeat ? "text-[#1ed760] bg-[#1ed760]/10" : "text-white/60 hover:text-white"
              }`}
            >
              <Repeat className="w-5 h-5" />
            </button>
          </div>
          
          {/* Local-only indicator */}
          {isLocalPaused && (
            <div className="flex items-center justify-center gap-1 mb-4 text-xs font-bold text-[#1ed760] animate-pulse">
              <Headphones className="w-4 h-4" />
              <span>PAUSED LOCALLY - SYNC ON PLAY</span>
            </div>
          )}

          {/* Secondary Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {/* Like */}
              <button
                onClick={() => setIsLiked(!isLiked)}
                className={`p-2 rounded-lg transition-colors ${
                  isLiked ? "text-red-500" : "text-white/60 hover:text-white"
                }`}
              >
                <Heart className={`w-5 h-5 ${isLiked ? "fill-current" : ""}`} />
              </button>

              {/* Share */}
              <button className="p-2 text-white/60 hover:text-white rounded-lg transition-colors">
                <Share2 className="w-5 h-5" />
              </button>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-2">
              <button
                onClick={toggleMute}
                className="p-2 text-white/60 hover:text-white rounded-lg transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-5 h-5" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
              </button>

              <div
                ref={volumeSliderRef}
                onClick={handleVolumeChange}
                className="w-24 h-1.5 bg-white/10 rounded-full cursor-pointer overflow-hidden"
              >
                <div
                  className="h-full bg-white/60 rounded-full"
                  style={{ width: `${isMuted ? 0 : volume * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Queue Info */}
          {queue.length > 0 && (
            <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-sm text-white/40">
              <span className="flex items-center gap-2">
                <ListMusic className="w-4 h-4" />
                {queue.length} tracks in queue
              </span>
              <span>
                Track {currentIndex + 1} of {queue.length}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;

