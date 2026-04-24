"use client";

import React from "react";
import { motion } from "framer-motion";
import { Play, Pause, Clock, Music, Disc3 } from "lucide-react";

/**
 * Format duration from seconds to MM:SS
 * @param {number} seconds 
 * @returns {string}
 */
const formatDuration = (seconds) => {
  if (!seconds || isNaN(seconds)) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

/**
 * Format duration from string (e.g., "3:45") to seconds
 * @param {string} durationStr 
 * @returns {number}
 */
const parseDuration = (durationStr) => {
  if (!durationStr) return 0;
  const parts = durationStr.split(":");
  if (parts.length === 2) {
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
  }
  return 0;
};

/**
 * Song List Component
 * @param {Object} props
 * @param {Array} props.tracks - Array of tracks
 * @param {string} props.currentTrackId - Currently playing track ID
 * @param {boolean} props.isPlaying - Whether audio is playing
 * @param {Function} props.onTrackClick - Callback when track is clicked
 * @param {Function} props.onPlayPause - Callback for play/pause toggle
 */
export const SongList = ({
  tracks = [],
  currentTrackId,
  isPlaying,
  onTrackClick,
  onPlayPause,
  layout = "vertical" // "vertical" or "horizontal"
}) => {
  const handleTrackClick = (track, index) => {
    if (onTrackClick) {
      onTrackClick(track, tracks, index);
    }
  };

  const handlePlayPause = (e, track) => {
    e.stopPropagation();
    if (onPlayPause) {
      onPlayPause(track);
    }
  };

  if (!tracks || tracks.length === 0) {
    return (
      <div className="text-center py-12">
        <Music className="w-12 h-12 text-white/20 mx-auto mb-4" />
        <p className="text-white/50 text-sm">No tracks available</p>
      </div>
    );
  }

  if (layout === "horizontal") {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
        {tracks.map((track, index) => {
          const isCurrentTrack = track.id === currentTrackId;
          const trackDuration = track.duration 
            ? (typeof track.duration === 'string' ? parseDuration(track.duration) : track.duration)
            : 0;

          return (
            <motion.div
              key={track.id || index}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => handleTrackClick(track, index)}
              className={`
                relative group flex-shrink-0 w-44 snap-start cursor-pointer transition-all
                bg-white/[0.03] border border-white/5 rounded-2xl p-3 hover:bg-white/[0.06] hover:border-white/10
                ${isCurrentTrack ? "ring-2 ring-[#22c55e]/30" : ""}
              `}
            >
              {/* Card Image Wrapper */}
              <div className="relative aspect-square rounded-xl bg-white/5 overflow-hidden mb-3 shadow-lg">
                {track.thumbnail ? (
                  <img 
                    src={track.thumbnail} 
                    alt={track.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Disc3 className="w-10 h-10 text-white/20" />
                  </div>
                )}
                
                {/* Play/Pause Overlay */}
                <div className={`
                  absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity duration-300
                  ${isCurrentTrack ? "opacity-100" : "opacity-0 group-hover:opacity-100"}
                `}>
                  <button
                    onClick={(e) => handlePlayPause(e, track)}
                    className="w-12 h-12 bg-[#22c55e] text-black rounded-full flex items-center justify-center shadow-xl transform active:scale-90 transition-transform"
                  >
                    {isCurrentTrack && isPlaying ? (
                      <Pause className="w-6 h-6" fill="currentColor" />
                    ) : (
                      <Play className="w-6 h-6 ml-1" fill="currentColor" />
                    )}
                  </button>
                </div>

                {/* Duration Badge */}
                <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/60 backdrop-blur-md rounded text-[10px] font-bold text-white/90">
                  {formatDuration(trackDuration)}
                </div>
              </div>

              {/* Track Info */}
              <div className="space-y-1">
                <h4 className={`text-sm font-bold truncate ${
                  isCurrentTrack ? "text-[#22c55e]" : "text-white"
                }`}>
                  {track.title}
                </h4>
                <p className="text-xs text-white/50 truncate font-medium">
                  {track.artist || "Unknown Artist"}
                </p>
              </div>

              {/* Now Playing Glow */}
              {isCurrentTrack && isPlaying && (
                <div className="absolute -inset-px rounded-2xl border border-[#22c55e] opacity-50 pointer-events-none" />
              )}
            </motion.div>
          );
        })}
      </div>
    );
  }

  // Default Vertical Layout
  return (
    <div className="space-y-2">
      {tracks.map((track, index) => {
        const isCurrentTrack = track.id === currentTrackId;
        const trackDuration = track.duration 
          ? (typeof track.duration === 'string' ? parseDuration(track.duration) : track.duration)
          : 0;

        return (
          <motion.div
            key={track.id || index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => handleTrackClick(track, index)}
            className={`
              group flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all
              ${isCurrentTrack 
                ? "bg-[#22c55e]/10 border border-[#22c55e]/30" 
                : "bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] hover:border-white/10"
              }
            `}
          >
            {/* Track Number / Play Button */}
            <div className="relative w-10 h-10 shrink-0">
              <span className={`
                absolute inset-0 flex items-center justify-center text-sm font-medium
                ${isCurrentTrack ? "text-[#22c55e]" : "text-white/40"}
                group-hover:opacity-0 transition-opacity
              `}>
                {index + 1}
              </span>
              
              <button
                onClick={(e) => handlePlayPause(e, track)}
                className={`
                  absolute inset-0 flex items-center justify-center rounded-lg
                  ${isCurrentTrack 
                    ? "bg-[#22c55e] text-black" 
                    : "bg-white/10 text-white opacity-0 group-hover:opacity-100"
                  }
                  transition-all
                `}
              >
                {isCurrentTrack && isPlaying ? (
                  <Pause className="w-4 h-4" fill="currentColor" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
                )}
              </button>
            </div>

            <div className="w-10 h-10 rounded-lg bg-white/10 overflow-hidden shrink-0">
              {track.thumbnail ? (
                <img 
                  src={track.thumbnail} 
                  alt={track.title}
                  className="w-full h-full object-cover"
                />
              ) : null}
              <div 
                className={`w-full h-full items-center justify-center ${track.thumbnail ? 'hidden' : 'flex'}`}
              >
                <Disc3 className="w-5 h-5 text-white/30" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <h4 className={`text-sm font-medium truncate ${
                isCurrentTrack ? "text-[#22c55e]" : "text-white"
              }`}>
                {track.title}
              </h4>
              <p className="text-xs text-white/50 truncate">
                {track.artist}
                {track.genre && (
                  <span className="ml-2 text-white/30">â€¢ {track.genre}</span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 text-white/40 shrink-0">
              <Clock className="w-3.5 h-3.5" />
              <span className="text-xs font-medium">
                {formatDuration(trackDuration)}
              </span>
            </div>

            {isCurrentTrack && isPlaying && (
              <div className="flex items-end gap-0.5 h-4 shrink-0">
                <motion.div animate={{ height: [4, 12, 4] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-1 bg-[#22c55e] rounded-full" />
                <motion.div animate={{ height: [4, 16, 4] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.1 }} className="w-1 bg-[#22c55e] rounded-full" />
                <motion.div animate={{ height: [4, 10, 4] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.2 }} className="w-1 bg-[#22c55e] rounded-full" />
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
};

export default SongList;

