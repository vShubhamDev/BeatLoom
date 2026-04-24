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
  Users,
  Crown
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
 * Full-featured music player with Global Sync & Permission Visibility
 */
export const AudioPlayer = ({
  currentTrack,
  queue = [],
  currentIndex = 0,
  onNext,
  onPrevious,
  onTrackEnd,
  onPlay,    
  onPause,   
  onVolumeChange, 
  onShuffleToggle, // NEW
  onRepeatToggle,  // NEW
  isShuffle: globalShuffle = false, // NEW
  isRepeat: globalRepeat = false,   // NEW
  volume: globalVolume = 1, 
  roomPermissions = {}, // NEW
  canControl = true,    // NEW
  compact = false
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [buffering, setBuffering] = useState(false);
  
  const progressRef = useRef(null);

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

  // Handle play/pause toggle (Synchronized)
  const handlePlayPause = useCallback(() => {
    if (!currentTrack || !canControl) return;

    if (isPlaying) {
      if (onPause) onPause();
    } else {
      if (onPlay) onPlay();
    }
  }, [isPlaying, currentTrack, onPlay, onPause, canControl]);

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

  // Handle volume change (Global)
  const handleVolumeChange = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    
    if (onVolumeChange) onVolumeChange(percentage);
    else audioPlayer.setVolume(percentage);
  }, [onVolumeChange]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (onVolumeChange) onVolumeChange(nextMuted ? 0 : (globalVolume || 1));
  }, [isMuted, globalVolume, onVolumeChange]);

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

  const isEveryonePlay = roomPermissions.playControl === 'everyone';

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
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">
          <button onClick={handlePrevious} className="p-2 text-white/60 hover:text-white transition-colors">
            <SkipBack className="w-5 h-5" />
          </button>
          
          <button
            onClick={handlePlayPause}
            className="w-10 h-10 rounded-full bg-[#22c55e] flex items-center justify-center text-black hover:scale-105 transition-transform"
          >
            {isPlaying ? <Pause className="w-5 h-5" fill="currentColor" /> : <Play className="w-5 h-5 ml-0.5" fill="currentColor" />}
          </button>
          
          <button onClick={handleNext} className="p-2 text-white/60 hover:text-white transition-colors">
            <SkipForward className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // Full player mode
  return (
    <div className="bg-[#1a1a1e] rounded-2xl border border-white/5 p-4 md:p-6 overflow-hidden">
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
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#22c55e]/20 to-transparent">
                <ListMusic className="w-16 h-16 text-white/20" />
              </div>
            )}
          </div>
        </div>

        {/* Track Info & Controls */}
        <div className="flex-1 flex flex-col">
          {/* Permission Status */}
          <div className="flex items-center gap-2 mb-3">
             {isEveryonePlay ? (
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#22c55e]/10 border border-[#22c55e]/20">
                      <Users size={10} className="text-[#22c55e]" />
                      <span className="text-[9px] font-bold text-[#22c55e] uppercase tracking-wider">Public Access</span>
                  </div>
             ) : (
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                      <Crown size={10} className="text-amber-500" />
                      <span className="text-[9px] font-bold text-amber-500 uppercase tracking-wider">Host Exclusive</span>
                  </div>
             )}
          </div>

          <div className="mb-4">
            <h2 className="text-xl md:text-2xl font-bold text-white mb-1 truncate">{currentTrack.title}</h2>
            <p className="text-white/60 text-base md:text-lg truncate">{currentTrack.artist}</p>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div onClick={handleSeek} className="h-2 bg-white/10 rounded-full cursor-pointer overflow-hidden group">
              <motion.div className="h-full bg-[#22c55e] rounded-full relative" style={{ width: `${progress}%` }}>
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
            <button
              onClick={() => onShuffleToggle && onShuffleToggle()}
              disabled={!canControl}
              className={`p-2 rounded-lg transition-colors ${globalShuffle ? "text-[#22c55e] bg-[#22c55e]/10" : "text-white/60 hover:text-white"} ${!canControl ? 'opacity-30 cursor-not-allowed' : ''}`}
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button onClick={handlePrevious} disabled={!canControl} className={`p-2 text-white hover:text-white/80 transition-colors ${!canControl ? 'opacity-30 cursor-not-allowed' : ''}`}>
              <SkipBack className="w-7 h-7" />
            </button>

            <button
              onClick={handlePlayPause}
              disabled={buffering || !canControl}
              className="w-14 h-14 rounded-full bg-[#22c55e] flex items-center justify-center text-black hover:scale-105 active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {buffering ? <div className="w-6 h-6 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : 
               isPlaying ? <Pause className="w-7 h-7" fill="currentColor" /> : <Play className="w-7 h-7 ml-0.5" fill="currentColor" />}
            </button>

            <button onClick={handleNext} disabled={!canControl} className={`p-2 text-white hover:text-white/80 transition-colors ${!canControl ? 'opacity-30 cursor-not-allowed' : ''}`}>
              <SkipForward className="w-7 h-7" />
            </button>

            <button
              onClick={() => onRepeatToggle && onRepeatToggle()}
              disabled={!canControl}
              className={`p-2 rounded-lg transition-colors ${globalRepeat ? "text-[#22c55e] bg-[#22c55e]/10" : "text-white/60 hover:text-white"} ${!canControl ? 'opacity-30 cursor-not-allowed' : ''}`}
            >
              <Repeat className="w-5 h-5" />
            </button>
          </div>

          {/* Secondary Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button onClick={() => setIsLiked(!isLiked)} className={`p-2 rounded-lg transition-colors ${isLiked ? "text-[#22c55e]" : "text-white/60 hover:text-white"}`}>
                <Heart className={`w-5 h-5 ${isLiked ? "fill-current" : ""}`} />
              </button>
              <button className="p-2 text-white/60 hover:text-white rounded-lg transition-colors">
                <Share2 className="w-5 h-5" />
              </button>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col gap-1 items-end min-w-[100px]">
                <div className="flex items-center justify-between w-full text-[10px] font-bold text-white/30 uppercase tracking-tighter">
                   <span>Vol</span>
                   <span>{Math.round((isMuted ? 0 : globalVolume) * 100)}%</span>
                </div>
                <div className="flex items-center gap-2 w-full">
                  <button onClick={toggleMute} className="text-white/40 hover:text-white transition-colors">
                    {isMuted || globalVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <div onClick={handleVolumeChange} className="flex-1 h-1.5 bg-white/10 rounded-full cursor-pointer group overflow-hidden relative">
                    <div 
                      className="h-full bg-white/60 group-hover:bg-[#22c55e] transition-all rounded-full" 
                      style={{ width: `${isMuted ? 0 : globalVolume * 100}%` }} 
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;
