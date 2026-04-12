"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";

// ─── Constants from Inspection ──────────────────────────────────────────────
const BLUE_HIGHLIGHT = "#2196f3";
const BG_PURE_BLACK = "#000000";
const SECONDARY_TEXT = "#999999";
const ROW_HEIGHT = "64px";

// ─── Inline SVG Icons ───────────────────────────────────────────────────────
const PlayIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <path d="M7 5l12 7-12 7V5z" />
  </svg>
);
const PauseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16" rx="1.5" />
    <rect x="14" y="4" width="4" height="16" rx="1.5" />
  </svg>
);
const PrevIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="19,20 9,12 19,4" />
    <rect x="5" y="4" width="2" height="16" rx="1" />
  </svg>
);
const NextIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5,4 15,12 5,20" />
    <rect x="17" y="4" width="2" height="16" rx="1" />
  </svg>
);
const ShuffleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
  </svg>
);
const RepeatIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="17 1 21 5 17 9" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <polyline points="7 23 3 19 7 15" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);
const VolumeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);
const ListIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <line x1="3" y1="6" x2="3.01" y2="6" />
    <line x1="3" y1="12" x2="3.01" y2="12" />
    <line x1="3" y1="18" x2="3.01" y2="18" />
  </svg>
);

// ─── Songs List ─────────────────────────────────────────────────────────────
const SONGS = [
  { id: 1, title: "Lemonade", artist: "Shtriker Big Band", duration: "2:22", thumb: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=80&h=80&fit=crop&auto=format" },
  { id: 2, title: "Opening Presents", artist: "Borrtex", duration: "1:24", thumb: "https://images.unsplash.com/photo-1543852786-1cf6624b9987?w=180&h=180&fit=crop&auto=format" },
  { id: 3, title: "Faster Than My Dreams", artist: "Moon", duration: "3:16", thumb: "https://images.unsplash.com/photo-1446941611757-91d2c3bd3d45?w=80&h=80&fit=crop&auto=format" },
  { id: 4, title: "Give it Up", artist: "Roy Young", duration: "2:30", thumb: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=80&h=80&fit=crop&auto=format" },
  { id: 5, title: "Clockwork", artist: "Hans Johnson", duration: "2:01", thumb: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=80&h=80&fit=crop&auto=format" },
  { id: 6, title: "Things End", artist: "Thonio", duration: "1:24", thumb: "https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=80&h=80&fit=crop&auto=format" },
  { id: 7, title: "The Future Is Now", artist: "MARLOE.", duration: "3:26", thumb: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=80&h=80&fit=crop&auto=format" },
  { id: 8, title: "Saturn", artist: "Curtis Cole", duration: "2:57", thumb: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=80&h=80&fit=crop&auto=format" },
  { id: 9, title: "Cold", artist: "Anthony Lazaro", duration: "3:18", thumb: "https://images.unsplash.com/photo-1534258936925-c58bed479fcb?w=80&h=80&fit=crop&auto=format" },
];

const fmt = (s) => {
  if (!s || isNaN(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

export default function ElfsightAudioPlayer() {
  const [currentIdx, setCurrentIdx] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isShuffle, setIsShuffle] = useState(true);
  const [isRepeat, setIsRepeat] = useState(false);
  const [showPlaylist, setShowPlaylist] = useState(true);
  const [buffering, setBuffering] = useState(false);

  const audioRef = useRef(null);
  const progressRef = useRef(null);
  const song = SONGS[currentIdx];

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setCurrentTime(a.currentTime);
    const onDur = () => setDuration(a.duration);
    const onEnd = () => (isRepeat ? (a.currentTime = 0, a.play()) : handleNext());
    const onWait = () => setBuffering(true);
    const onPlay = () => (setIsPlaying(true), setBuffering(false));
    const onPause = () => setIsPlaying(false);
    
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("durationchange", onDur);
    a.addEventListener("ended", onEnd);
    a.addEventListener("waiting", onWait);
    a.addEventListener("playing", onPlay);
    a.addEventListener("pause", onPause);
    
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("durationchange", onDur);
      a.removeEventListener("ended", onEnd);
      a.removeEventListener("waiting", onWait);
      a.removeEventListener("playing", onPlay);
      a.removeEventListener("pause", onPause);
    };
  }, [isRepeat]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.src = `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${(currentIdx % 9) + 1}.mp3`;
    if (isPlaying) a.play().catch(() => {});
  }, [currentIdx]);

  const handlePlayPause = () => {
    const a = audioRef.current;
    if (!a) return;
    isPlaying ? a.pause() : a.play().catch(() => {});
  };

  const handleNext = () => {
    setCurrentIdx(prev => (isShuffle ? Math.floor(Math.random() * SONGS.length) : (prev + 1) % SONGS.length));
  };

  const handlePrev = () => {
    const a = audioRef.current;
    if (a && a.currentTime > 3) { a.currentTime = 0; }
    else setCurrentIdx(prev => (prev - 1 + SONGS.length) % SONGS.length);
  };

  const handleSeek = (e) => {
    if (!progressRef.current || !duration) return;
    const rect = progressRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const t = (x / rect.width) * duration;
    audioRef.current.currentTime = t;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div style={{
      width: "100%",
      maxWidth: "600px",
      minHeight: "500px",
      background: BG_PURE_BLACK,
      borderRadius: "20px",
      overflow: "hidden",
      boxShadow: "0 0 80px rgba(33, 150, 243, 0.4)",
      display: "flex",
      flexDirection: "column",
      fontFamily: "Inter, sans-serif",
      userSelect: "none",
    }}>
      <style>{`
        .ep-row:hover { background: rgba(255, 255, 255, 0.05); }
        .ep-row.active { background: rgba(255, 255, 255, 0.08); }
        .ep-ctrl:hover { color: #fff; }
        .ep-ctrl.active { color: ${BLUE_HIGHLIGHT} !important; }
        .ep-scroll::-webkit-scrollbar { width: 4px; }
        .ep-scroll::-webkit-scrollbar-track { background: transparent; }
        .ep-scroll::-webkit-scrollbar-thumb { background: #333; border-radius: 99px; }
      `}</style>
      
      <audio ref={audioRef} />

      {/* Header Section */}
      <div style={{ display: "flex", padding: "32px", gap: "32px", alignItems: "flex-start" }}>
        {/* Album Art */}
        <div style={{ 
          width: "180px", 
          height: "180px", 
          borderRadius: "12px", 
          overflow: "hidden", 
          flexShrink: 0,
          background: "#111"
        }}>
          <img src={song.thumb} alt={song.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>

        {/* Info & Controls Stack */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "180px", justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: "#fff" }}>{song.title}</h2>
            <p style={{ margin: "4px 0 0", fontSize: "14px", color: SECONDARY_TEXT }}>{song.artist}</p>
          </div>

          {/* Progress Bar Area */}
          <div style={{ marginTop: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "12px", color: SECONDARY_TEXT }}>
              <span>{fmt(currentTime)}</span>
              <span>{duration > 0 ? fmt(duration) : song.duration}</span>
            </div>
            <div 
              ref={progressRef}
              onClick={handleSeek}
              style={{ height: "4px", background: "#333", borderRadius: "2px", cursor: "pointer", position: "relative" }}
            >
              <div style={{ width: `${progress}%`, height: "100%", background: BLUE_HIGHLIGHT, borderRadius: "2px" }} />
              <div style={{ 
                position: "absolute", 
                left: `${progress}%`, 
                top: "50%", 
                transform: "translate(-50%, -50%)", 
                width: "12px", 
                height: "12px", 
                background: "#fff", 
                borderRadius: "50%",
                boxShadow: "0 2px 4px rgba(0,0,0,0.5)"
              }} />
            </div>
          </div>

          {/* Controls Bar */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button onClick={handlePrev} className="ep-ctrl" style={{ background: "none", border: "none", color: SECONDARY_TEXT, cursor: "pointer" }}><PrevIcon /></button>
              <button 
                onClick={handlePlayPause} 
                style={{ 
                  width: "48px", 
                  height: "48px", 
                  background: "none", 
                  border: "2px solid rgba(255,255,255,0.2)", 
                  color: "#fff", 
                  borderRadius: "50%", 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center",
                  cursor: "pointer"
                }}
              >
                {buffering ? <div className="animate-spin" style={{ width: "20px", height: "20px", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%" }} /> : isPlaying ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button onClick={handleNext} className="ep-ctrl" style={{ background: "none", border: "none", color: SECONDARY_TEXT, cursor: "pointer" }}><NextIcon /></button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", color: SECONDARY_TEXT }}>
              <button onClick={() => setIsShuffle(!isShuffle)} className={`ep-ctrl ${isShuffle ? "active" : ""}`} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}><ShuffleIcon /></button>
              <button onClick={() => setIsRepeat(!isRepeat)} className={`ep-ctrl ${isRepeat ? "active" : ""}`} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}><RepeatIcon /></button>
              <button className="ep-ctrl" style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}><VolumeIcon /></button>
              <button onClick={() => setShowPlaylist(!showPlaylist)} className={`ep-ctrl ${showPlaylist ? "active" : ""}`} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}><ListIcon /></button>
            </div>
          </div>
        </div>
      </div>

      {/* Playlist Section */}
      {showPlaylist && (
        <div className="ep-scroll" style={{ flex: 1, overflowY: "auto", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          {SONGS.map((s, idx) => (
            <div 
              key={s.id} 
              onClick={() => setCurrentIdx(idx)}
              className={`ep-row ${currentIdx === idx ? "active" : ""}`}
              style={{ 
                height: ROW_HEIGHT, 
                display: "flex", 
                alignItems: "center", 
                padding: "0 32px", 
                gap: "16px", 
                cursor: "pointer",
                transition: "background 0.2s"
              }}
            >
              <div style={{ width: "48px", height: "48px", borderRadius: "6px", overflow: "hidden", flexShrink: 0 }}>
                <img src={s.thumb} alt={s.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: "16px", fontWeight: 600, color: currentIdx === idx ? BLUE_HIGHLIGHT : "#fff", truncate: true }}>{s.title}</p>
                <p style={{ margin: "2px 0 0", fontSize: "13px", color: SECONDARY_TEXT, truncate: true }}>{s.artist}</p>
              </div>
              <div style={{ fontSize: "14px", color: SECONDARY_TEXT }}>{s.duration}</div>
            </div>
          ))}
        </div>
      )}

      {/* Footer Branding */}
      <div style={{ padding: "12px", borderTop: "1px solid rgba(255,255,255,0.05)", display: "flex", justifyContent: "center" }}>
        <a 
          href="https://elfsight.com" 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ 
            fontSize: "10px", 
            textDecoration: "none", 
            color: "rgba(255,255,255,0.2)", 
            border: "1px solid rgba(255,255,255,0.1)", 
            borderRadius: "20px", 
            padding: "4px 12px" 
          }}
        >
          Free Audio Player Widget
        </a>
      </div>
    </div>
  );
}
