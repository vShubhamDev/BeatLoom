"use client";

import React, { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Music, ChevronLeft, Search, X, Youtube, Play, Clock, Disc3 } from "lucide-react";
import PremiumLoader from "./ui/PremiumLoader";
import { AudioPlayer } from "./AudioPlayer";
import { searchTracks } from "../services/musicApi";
import audioPlayer from "../services/audioPlayerNative";

/**
 * Format duration from seconds to MM:SS
 */
const formatDuration = (seconds) => {
  if (!seconds || isNaN(seconds)) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

/**
 * Music Card Component - Individual track card
 */
export const MusicCard = ({ track, onClick, isPlaying, isLoading }) => {
  return (
    <motion.button
      onClick={() => onClick(track)}
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      className="relative w-full text-left group"
    >
      <div className="relative overflow-hidden rounded-2xl bg-[#1a1a1e] border border-white/5 hover:border-white/10 p-4 h-48 flex flex-col">
        {/* Thumbnail */}
        <div className="w-full h-24 rounded-xl bg-white/10 overflow-hidden mb-3 relative flex-shrink-0">
          {track.thumbnail ? (
            <img
              src={track.thumbnail}
              alt={track.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = "none";
                e.target.nextSibling.style.display = "flex";
              }}
            />
          ) : null}
          <div
            className={`w-full h-full items-center justify-center ${track.thumbnail ? 'hidden' : 'flex'}`}
          >
            <Disc3 className="w-8 h-8 text-white/20" />
          </div>
        </div>

        {/* Content */}
        <div className="relative flex-1 min-h-0">
          <h3 className="text-sm font-bold text-white mb-1 line-clamp-2 leading-tight">{track.title}</h3>
          <p className="text-xs text-white/50 truncate block mt-auto">{track.artist}</p>
        </div>

        {/* Duration Badge */}
        <div className="absolute bottom-4 right-4 flex items-center gap-1 text-white/40">
          <Clock className="w-3 h-3" />
          <span className="text-[10px] font-medium">
            {formatDuration(track.duration)}
          </span>
        </div>

        {/* Hover Play Button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-[2px] rounded-2xl">
          {isLoading ? (
            <PremiumLoader size="medium" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#ef4444] flex items-center justify-center shadow-xl">
              {isPlaying ? (
                <div className="flex items-center gap-0.5">
                  <motion.div
                    animate={{ height: [4, 12, 4] }}
                    transition={{ repeat: Infinity, duration: 0.5 }}
                    className="w-1 bg-black rounded-full"
                  />
                  <motion.div
                    animate={{ height: [4, 16, 4] }}
                    transition={{ repeat: Infinity, duration: 0.5, delay: 0.1 }}
                    className="w-1 bg-black rounded-full"
                  />
                  <motion.div
                    animate={{ height: [4, 10, 4] }}
                    transition={{ repeat: Infinity, duration: 0.5, delay: 0.2 }}
                    className="w-1 bg-black rounded-full"
                  />
                </div>
              ) : (
                <Play className="w-7 h-7 text-black ml-0.5" fill="currentColor" />
              )}
            </div>
          )}
        </div>
      </div>
    </motion.button>
  );
};

/**
 * Music Streaming Module
 * Main component that shows individual music cards and audio player
 * Sync-ready structure for external control
 */
export const MusicStreaming = () => {
  // State
  const [currentTrack, setCurrentTrack] = useState(null);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Handle track selection - individual track cards
  const handleTrackSelect = useCallback((track) => {
    setCurrentTrack(track);
    // Create a queue with just this track (or could add to existing queue)
    setQueue([track]);
    setCurrentIndex(0);
    setIsPlaying(true);
  }, []);

  // Handle play/pause toggle
  const handlePlayPause = useCallback((track) => {
    if (currentTrack?.id === track?.id) {
      // Toggle current track
      audioPlayer.toggle();
      setIsPlaying(!isPlaying);
    } else {
      // Play new track
      handleTrackSelect(track);
    }
  }, [currentTrack, isPlaying, handleTrackSelect]);

  // Handle next track
  const handleNext = useCallback(() => {
    if (queue.length === 0) return;

    const nextIndex = (currentIndex + 1) % queue.length;
    const nextTrack = queue[nextIndex];

    setCurrentIndex(nextIndex);
    setCurrentTrack(nextTrack);
    setIsPlaying(true);
  }, [queue, currentIndex]);

  // Handle previous track
  const handlePrevious = useCallback(() => {
    if (queue.length === 0) return;

    const prevIndex = currentIndex === 0 ? queue.length - 1 : currentIndex - 1;
    const prevTrack = queue[prevIndex];

    setCurrentIndex(prevIndex);
    setCurrentTrack(prevTrack);
    setIsPlaying(true);
  }, [queue, currentIndex]);

  // Handle track end
  const handleTrackEnd = useCallback(() => {
    if (queue.length > 0) {
      handleNext();
    } else {
      setIsPlaying(false);
    }
  }, [queue.length, handleNext]);

  // Handle search
  const handleSearch = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    setHasSearched(true);
    try {
      const results = await searchTracks(query);
      setSearchResults(results);
    } catch (error) {
      console.error("[MusicStreaming] Search error:", error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Search debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchQuery) {
        handleSearch(searchQuery);
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [searchQuery, handleSearch]);

  // Clear search
  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setSearchResults([]);
    setHasSearched(false);
  }, []);

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // SYNC-READY METHODS - Can be called externally for synchronized playback
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

  /**
   * External play trigger - for sync integration
   * @param {string} songUrl - Audio URL
   * @param {number} time - Start time in seconds
   * @param {Object} metadata - Track metadata
   */
  const externalPlay = useCallback(async (songUrl, time = 0, metadata = {}) => {
    const track = {
      ...metadata,
      audioUrl: songUrl
    };
    setCurrentTrack(track);
    setIsPlaying(true);

    // Use audio player's external play method
    return await audioPlayer.externalPlay(songUrl, time, metadata);
  }, []);

  /**
   * External seek trigger - for sync integration
   * @param {number} time - Time in seconds
   */
  const externalSeek = useCallback((time) => {
    audioPlayer.externalSeek(time);
  }, []);

  /**
   * External pause trigger - for sync integration
   */
  const externalPause = useCallback(() => {
    audioPlayer.externalPause();
    setIsPlaying(false);
  }, []);

  /**
   * External resume trigger - for sync integration
   */
  const externalResume = useCallback(() => {
    audioPlayer.externalResume();
    setIsPlaying(true);
  }, []);

  /**
   * Get current playback state for sync
   * @returns {Object} Current state with time and track info
   */
  const getSyncState = useCallback(() => {
    return {
      currentTime: audioPlayer.getCurrentTime(),
      isPlaying: audioPlayer.isPlaying,
      track: currentTrack,
      isReady: audioPlayer.isReady()
    };
  }, [currentTrack]);

  // Expose sync methods via ref or global (for socket integration later)
  useEffect(() => {
    // Attach to window for external access (socket sync)
    if (typeof window !== "undefined") {
      window.antigravityPlayer = {
        play: externalPlay,
        seek: externalSeek,
        pause: externalPause,
        resume: externalResume,
        getState: getSyncState,
        getCurrentTime: () => audioPlayer.getCurrentTime(),
        isReady: () => audioPlayer.isReady()
      };
    }

    return () => {
      if (typeof window !== "undefined") {
        delete window.antigravityPlayer;
      }
    };
  }, [externalPlay, externalSeek, externalPause, externalResume, getSyncState]);

  return (
    <div className="h-full flex flex-col bg-[#0c0c0e]">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Youtube className="w-6 h-6 text-[#ff0000]" />
          <h1 className="text-lg font-bold text-white">
            YouTube Search
          </h1>
        </div>

        {/* Search Bar */}
        <div className="flex-1 max-w-md ml-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search YouTube for songs, artists..."
              className="w-full pl-10 pr-10 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#ef4444]/50"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <AnimatePresence mode="wait">
          {!hasSearched && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full flex flex-col items-center justify-center text-white/50"
            >
              <Youtube className="w-16 h-16 text-white/10 mb-4" />
              <p>Search for a track or artist to start streaming from YouTube.</p>
            </motion.div>
          )}

          {hasSearched && (
            <motion.div
              key="search"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium text-white">
                  {isSearching ? "Searching..." : `Found ${searchResults.length} results`}
                </h2>
              </div>

               {isSearching ? (
                <div className="flex items-center justify-center py-12">
                  <PremiumLoader size="small" />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {searchResults.map((track, i) => (
                    <MusicCard
                      key={track.id || i}
                      track={track}
                      onClick={handleTrackSelect}
                      isPlaying={currentTrack?.id === track.id && isPlaying}
                      isLoading={false}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Player Bar - Fixed at bottom */}
      {currentTrack && (
        <div className="border-t border-white/5 p-4 bg-[#0a0a0c]">
          <AudioPlayer
            currentTrack={currentTrack}
            queue={queue}
            currentIndex={currentIndex}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onTrackEnd={handleTrackEnd}
            compact={true}
          />
        </div>
      )}
    </div>
  );
};

export default MusicStreaming;
