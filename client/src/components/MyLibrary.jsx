"use client";

import React from "react";
import { motion } from "framer-motion";
import { Library, ArrowRight } from "lucide-react";
import SongList from "./SongList";

/**
 * My Library Component
 * Shows a horizontal list of recently played or saved tracks
 */
export const MyLibrary = ({ tracks = [], currentTrackId, isPlaying, onTrackClick, onPlayPause }) => {
  return (
    <div className="py-8">
      <div className="flex items-center justify-between mb-6 px-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#ef4444]/10 flex items-center justify-center">
            <Library className="w-5 h-5 text-[#ef4444]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">In My Library</h2>
            <p className="text-sm text-white/40">Your synchronized collection</p>
          </div>
        </div>
        
        <button className="flex items-center gap-2 text-sm font-medium text-white/40 hover:text-white transition-colors group">
          View All
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      <div className="-mx-2 px-2">
        <SongList
          tracks={tracks}
          currentTrackId={currentTrackId}
          isPlaying={isPlaying}
          onTrackClick={onTrackClick}
          onPlayPause={onPlayPause}
          layout="horizontal"
        />
      </div>
    </div>
  );
};

export default MyLibrary;
