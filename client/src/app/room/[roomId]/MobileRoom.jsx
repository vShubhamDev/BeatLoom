"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
    ListMusic, Smartphone, Zap, Heart, Disc3, ExternalLink,
    Music, Music4, Library, FolderUp, Upload, Pause, SkipBack, SkipForward,
    VolumeX, MonitorSpeaker, Link2, LifeBuoy, CreditCard, LogOut, QrCode, Menu, Sparkles,
    MessageCircle, Play, Plus, Search, Send, Smile, Users, Volume2, X, Youtube, Crown,
    ChevronLeft, ChevronRight, Copy, ChevronsUpDown, BadgeCheck, Bell, Home, Settings2, Globe, Lock
} from "lucide-react";
import UserList from "../../../components/UserList";
import MyLibrary from "../../../components/MyLibrary";
import { FastQRCode } from "../../../components/FastQRCode";
import PremiumLoader from "../../../components/ui/PremiumLoader";


const NavButton = ({ tab, name, icon: Icon, activeTab, setActiveTab, hasUnread }) => {
    const isActive = activeTab === tab;
    return (
        <button
            onClick={() => setActiveTab(tab)}
            className={`relative flex flex-col items-center justify-center flex-1 h-full space-y-1 transition-all duration-300 ease-out active:scale-90 ${isActive ? "text-white" : "text-white/40 hover:text-white/70"}`}
        >
            <div className="relative">
                <Icon size={isActive ? 24 : 24} className={`transition-all duration-300 ${isActive ? "text-[#22c55e] drop-shadow-[0_0_10px_rgba(30,215,96,0.3)]" : ""}`} strokeWidth={isActive ? 2.5 : 2} />
                {isActive && (
                    <motion.div
                        layoutId="navBlob"
                        className="absolute inset-0 bg-[#22c55e]/20 rounded-full blur-md -z-10 scale-150"
                    />
                )}
                {hasUnread && !isActive && (
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-white rounded-full border border-[#0d0d0f] shadow-[0_0_5px_rgba(255,255,255,0.8)]" />
                )}
            </div>
            <span className={`text-[9px] uppercase tracking-widest transition-all duration-300 mt-1 ${isActive ? "font-black text-[#22c55e]" : "font-medium"}`}>{name}</span>
        </button>
    );
};

export default function MobileRoom({
    roomCode,
    clientId,
    user,
    audioSources,
    playbackState,
    listeners,
    messages,
    sendMessage,
    ntpStats,
    playQueue,
    togglePlayback,
    isPlaying,
    currentTrack,
    uiPosition,
    permissions,
    globalVolume,
    updateGlobalVolume,
    ytInput,
    setYtInput,
    handleYouTubeSearch,
    handleYouTubeAdd,
    uploading,
    isSearching,
    searchResults,
    isHost,
    roomPermissions,
    emojis,
    canControlPlay,
    nextTrack,
    prevTrack,
    toggleShuffle,
    toggleRepeat,
    updatePermissions,
    mounted,
    qrDataUrl,
    handleCopyQR,
    sliderVolume,
    setSliderVolume,
    isDraggingVolume,
    hasUnreadChat,
    isQROpen,
    setIsQROpen,
    isProfileOpen,
    setIsProfileOpen,
    setQrDataUrl,
    handleUploadClick,
    handlePlaylistClick,
    playlists = [],
    isLoadingPlaylists = false,
    publicPlaylists = [],
    isLoadingPublicPlaylists = false,
    handlePlayPublicPlaylist,
    handleTogglePlaylistPublic,
    handleDeletePlaylist,
    selectedPlaylist,
    setSelectedPlaylist,
    handleAddTracksClick,
    handleRemoveTrack,
    onCreatePlaylist = () => {}
}) {

    const [activeTab, setActiveTab] = useState("Home");

    const chatEndRef = useRef(null);
    const [chatInput, setChatInput] = useState("");
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);



    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (activeTab === "Live Chat") {
            scrollToBottom();
        }
    }, [messages, activeTab]);


    const insertEmoji = (emoji) => {
        setChatInput(prev => prev + emoji);
        setShowEmojiPicker(false);
    };

    return (
        <div className="flex flex-col h-[100dvh] bg-black text-white overflow-hidden relative font-sans selection:bg-[#22c55e]/30 selection:text-white">

            {/* --- Modals & Bottom Sheets --- */}

            {/* Backdrop for Sheets */}
            <AnimatePresence>
                {(isQROpen || isProfileOpen) && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 z-[990] backdrop-blur-sm"
                        onClick={() => { setIsQROpen(false); setIsProfileOpen(false); }}
                    />
                )}
            </AnimatePresence>

            {/* QR Code Bottom Sheet */}
            <AnimatePresence>
                {isQROpen && (
                    <motion.div
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="fixed inset-x-0 bottom-0 z-[1000] h-[80vh] bg-[#121214] rounded-t-[2.5rem] border-t border-white/10 shadow-[0_-20px_50px_rgba(0,0,0,0.5)] flex flex-col px-6"
                    >
                        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto my-4 shrink-0" />
                        <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col items-center justify-center py-10 px-6">
                            {/* Forced Square Container */}
                            <div className="bg-white rounded-[2rem] shadow-[0_20px_60px_rgba(0,0,0,0.3)] mb-8 flex items-center justify-center p-6 shrink-0 aspect-square" style={{ width: '220px' }}>
                                <FastQRCode 
                                    url={typeof window !== 'undefined' ? window.location.href : `https://beatloom.vercel.app/${roomCode}`}
                                    isVisible={isQROpen}
                                    onGenerated={(url) => setQrDataUrl(url)}
                                    size={180}
                                />
                            </div>

                            <h3 className="text-2xl font-black mb-2 text-center text-white">Scan to Join</h3>
                            <p className="text-white/40 text-center text-[13px] mb-8 max-w-[240px] leading-snug">
                                Scan or use code below to sync:
                            </p>
                            
                            <div className="bg-white/5 border border-white/10 px-6 py-2.5 rounded-2xl mb-12 flex items-center gap-3">
                                <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Code</span>
                                <span className="font-mono text-[#22c55e] text-xl font-black tracking-[0.2em]">{roomCode}</span>
                            </div>



                            <button
                                onClick={handleCopyQR}
                                className="w-full max-w-sm py-4 bg-[#22c55e] text-black font-black rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all shadow-[0_10px_20px_rgba(30,215,96,0.2)]"
                            >
                                <Copy size={20} /> COPY IMAGE
                            </button>
                            <button
                                onClick={() => setIsQROpen(false)}
                                className="w-full max-w-sm py-4 mt-3 text-white/50 font-bold active:bg-white/5 rounded-2xl transition-all"
                            >
                                Close
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Profile Bottom Sheet */}
            <AnimatePresence>
                {isProfileOpen && (
                    <motion.div
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="fixed inset-x-0 bottom-0 z-[1000] bg-[#121214] rounded-t-[2.5rem] border-t border-white/10 shadow-[0_-20px_50px_rgba(0,0,0,0.5)] flex flex-col px-6 pb-safe pb-8"
                    >
                        <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto my-4 shrink-0" />
                        <div className="flex flex-col">
                            <div className="flex items-center gap-4 py-6 border-b border-white/5">
                                {mounted ? (
                                    <img
                                        src={`https://api.dicebear.com/7.x/notionists/svg?seed=${user?.fullName || clientId}`}
                                        className="w-16 h-16 rounded-[1.2rem] bg-white/10 object-cover ring-2 ring-white/10"
                                    />
                                ) : (
                                    <div className="w-16 h-16 rounded-[1.2rem] bg-white/10 animate-pulse ring-2 ring-white/10" />
                                )}
                                <div className="flex flex-col min-w-0">
                                    <span className="text-xl font-black truncate">{user?.fullName || "Guest Account"}</span>
                                    <span className="text-sm font-medium text-white/40 truncate mt-0.5">{user?.email || "guest@beatloom.com"}</span>
                                </div>
                            </div>

                            <div className="py-2 space-y-4 max-h-[50vh] overflow-y-auto no-scrollbar">
                                {/* Global Volume */}
                                <div className="bg-white/5 p-4 rounded-2xl mx-1 mb-2">
                                    <div className="flex items-center justify-between mb-3 text-sm font-medium">
                                        <div className="flex items-center gap-2"><Volume2 size={16}/> Global Volume</div>
                                        <span className="text-white/50">{Math.round(globalVolume * 100)}%</span>
                                    </div>
                                    <input 
                                        type="range" min="0" max="1" step="0.01" value={globalVolume}
                                        onChange={(e) => updateGlobalVolume(parseFloat(e.target.value))}
                                        className="w-full accent-[#22c55e] outline-none bg-white/10 rounded-full h-1.5"
                                    />
                                </div>

                                <div className="bg-white/5 p-4 rounded-2xl mx-1 mb-2 space-y-3">
                                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-white/30 px-1">
                                        <span>System Synchronization</span>
                                        <span className={ntpStats.offset === 0 ? "text-yellow-500" : "text-[#22c55e]"}>
                                            {ntpStats.offset === 0 ? "STABILIZING..." : "SATELLITE SYNCED"}
                                        </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <div className="flex-1 bg-black/20 p-3 rounded-xl border border-white/5">
                                            <div className="text-[10px] text-white/40 uppercase mb-1">Offset</div>
                                            <div className="text-sm font-mono">{ntpStats.offset > 0 ? "+" : ""}{ntpStats.offset.toFixed(1)}ms</div>
                                        </div>
                                        <div className="flex-1 bg-black/20 p-3 rounded-xl border border-white/5">
                                            <div className="text-[10px] text-white/40 uppercase mb-1">Latency</div>
                                            <div className="text-sm font-mono">{ntpStats.rtt.toFixed(1)}ms</div>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => window.location.reload()}
                                        className="w-full py-2.5 bg-white/5 rounded-xl text-[11px] font-bold uppercase tracking-wider hover:bg-white/10 active:scale-[0.98] transition-all"
                                    >
                                        Calibrate Precise Clock
                                    </button>
                                </div>

                                {isHost ? (
                                    <div className="bg-white/5 p-5 rounded-2xl mx-1 mb-2">
                                        <div className="flex items-center justify-between mb-4">
                                            <p className="text-[11px] font-black tracking-widest text-[#22c55e] uppercase flex items-center gap-2">
                                                <Play size={14} /> Playback Control
                                            </p>
                                        </div>
                                        <div className="flex bg-black rounded-xl p-1 relative shadow-inner">
                                            <div
                                                className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg transition-all duration-300 ease-in-out ${roomPermissions?.playControl === 'admin'
                                                    ? 'bg-[#22c55e] left-[calc(50%+2px)]'
                                                    : 'bg-white/20 left-1'
                                                    }`}
                                            />
                                            <button
                                                onClick={() => updatePermissions({ ...roomPermissions, playControl: 'everyone' })}
                                                className={`flex-1 py-3 text-xs font-black z-10 transition-colors ${roomPermissions?.playControl !== 'admin' ? 'text-white' : 'text-white/40'}`}
                                            >
                                                EVERYONE
                                            </button>
                                            <button
                                                onClick={() => updatePermissions({ ...roomPermissions, playControl: 'admin' })}
                                                className={`flex-1 py-3 text-xs font-black z-10 transition-colors ${roomPermissions?.playControl === 'admin' ? 'text-black' : 'text-white/40'}`}
                                            >
                                                HOST ONLY
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-4 w-full px-4 py-3.5 text-sm font-bold text-white/50 border border-white/5 bg-transparent rounded-2xl mx-1 mb-2">
                                        <Settings2 size={20} className="text-white/20" /> Host controls permissions
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-2 mx-1 mb-2">
                                    <button onClick={() => { setIsProfileOpen(false); setIsQROpen(true); }} className="flex flex-col items-center justify-center gap-2 py-4 text-sm font-bold text-white bg-white/5 active:bg-white/10 rounded-2xl transition-all">
                                        <QrCode size={20} className="text-[#22c55e]" /> <span>Room QR</span>
                                    </button>
                                    <button 
                                        onClick={() => {
                                            navigator.clipboard.writeText(typeof window !== "undefined" ? window.location.href : roomCode);
                                            // Optional: Add a toast notification here
                                        }} 
                                        className="flex flex-col items-center justify-center gap-2 py-4 text-sm font-bold text-white bg-white/5 active:bg-white/10 rounded-2xl transition-all"
                                    >
                                        <Link2 size={20} className="text-[#22c55e]" /> <span>Copy Link</span>
                                    </button>
                                </div>


                                <Link href="/account?tab=billing" className="flex items-center gap-4 w-full px-4 py-3.5 text-sm font-bold text-white bg-[#22c55e]/10 active:bg-[#22c55e]/20 rounded-2xl transition-all">
                                    <Sparkles size={20} className="text-[#22c55e]" /> Upgrade to Premium
                                </Link>

                                <Link href="/account" className="flex items-center gap-4 w-full px-4 py-3.5 text-sm font-bold text-white/70 active:bg-white/5 rounded-2xl transition-all">
                                    <BadgeCheck size={20} className="text-white/40" /> My Account
                                </Link>
                                <button 
                                    onClick={async () => {
                                        try { window.location.href = "/login"; } catch (e) { }
                                    }}
                                    className="flex items-center gap-4 w-full px-4 py-3.5 mt-4 text-sm font-bold text-[#22c55e] bg-[#22c55e]/10 active:bg-[#22c55e]/20 rounded-2xl transition-all"
                                >
                                    <LogOut size={20} /> Log out completely
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* --- App Structure --- */}

            {/* Top Minimal Header */}
            <header className="absolute top-0 left-0 right-0 z-[60] bg-gradient-to-b from-black/90 via-black/50 to-transparent pt-safe-top pt-6 pb-6 px-6 flex justify-between items-center pointer-events-none">
                <div className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 pointer-events-auto shadow-lg">
                    <div className="w-2 h-2 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e] animate-pulse" />
                    <span className="font-bold text-xs tracking-widest uppercase">{roomCode}</span>
                </div>
                <button
                    onClick={() => setIsProfileOpen(true)}
                    className="w-10 h-10 rounded-full bg-white/5 overflow-hidden active:scale-95 transition-all outline outline-2 outline-white/10 pointer-events-auto shadow-lg"
                >
                    <img
                        src={`https://api.dicebear.com/7.x/notionists/svg?seed=${user?.fullName || clientId}`}
                        className="w-full h-full object-cover"
                    />
                </button>
            </header>

            {/* Scrollable Content Area */}
            {/* Added pt-32 to clear the header, pb-[160px] to clear absolute floating player and bottom nav */}
            <div className="flex-1 overflow-y-auto w-full relative z-10 pt-32 pb-[160px]">
                <AnimatePresence mode="wait">
                    {/* HOME TAB */}
                    {activeTab === "Home" && (
                        <motion.div
                            key="home"
                            initial={{ opacity: 0, scale: 0.96, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -10 }}
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            className="px-4 space-y-8 min-h-full origin-top"
                        >
                            <h1 className="text-3xl font-black tracking-tight mb-2">Welcome back</h1>
                            
                            {/* Horizontal scroll for public playlists */}
                            <div className="relative w-full overflow-hidden">
                                <div className="flex overflow-x-auto pb-6 -mx-4 px-4 snap-x snap-mandatory hide-scrollbar gap-4">
                                    {isLoadingPublicPlaylists ? (
                                        <div className="flex gap-4">
                                            {[1, 2, 3].map(i => (
                                                <div key={i} className="w-[140px] h-[180px] shrink-0 bg-white/5 rounded-[2rem] animate-pulse" />
                                            ))}
                                        </div>
                                    ) : publicPlaylists && publicPlaylists.length > 0 ? (
                                        publicPlaylists.map((playlist, idx) => (
                                            <div
                                                key={playlist._id}
                                                onClick={() => setSelectedPlaylist && setSelectedPlaylist(playlist)}
                                                className="group relative shrink-0 w-[140px] flex flex-col items-start justify-end p-4 rounded-[2rem] bg-white/5 border border-white/5 aspect-[4/5] active:scale-95 transition-all overflow-hidden snap-start cursor-pointer hover:bg-white/10"
                                            >
                                                {playlist.thumbnail ? (
                                                    <img
                                                        src={playlist.thumbnail}
                                                        alt={playlist.name}
                                                        className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-500"
                                                    />
                                                ) : (
                                                    <div className="absolute inset-0 bg-gradient-to-br from-[#22c55e]/20 to-black/80" />
                                                )}
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                                                <div className="relative z-10 w-full">
                                                    <div className="bg-[#22c55e] text-black w-10 h-10 rounded-full flex items-center justify-center mb-3 shadow-[0_0_20px_rgba(30,215,96,0.4)] transition-all duration-300">
                                                        <Plus size={20} className="stroke-black stroke-[3px]" />
                                                    </div>
                                                    <h3 className="font-bold text-white text-sm leading-tight drop-shadow-md line-clamp-2 mb-1">{playlist.name}</h3>
                                                    <p className="text-[10px] text-white/60 font-medium uppercase tracking-wider">{playlist.tracks?.length || 0} Tracks</p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="w-full p-8 rounded-[2.5rem] bg-white/5 border border-white/5 text-center flex flex-col items-center">
                                            <ListMusic size={32} className="text-white/20 mb-3" />
                                            <p className="text-sm font-bold text-white/40">No public playlists found</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h2 className="text-xl font-bold tracking-tight">Synchronized Queue</h2>
                                <div className="space-y-2">
                                    {audioSources.length === 0 ? (
                                        <div className="p-8 rounded-3xl bg-white/5 border border-white/5 text-center flex flex-col items-center">
                                            <Disc3 size={32} className="text-white/20 mb-3" />
                                            <p className="text-sm font-bold text-white/40">Queue is empty</p>
                                        </div>
                                    ) : (
                                        audioSources.map((track, idx) => (
                                            <div
                                                key={idx}
                                                onClick={() => playQueue(idx)}
                                                className={`flex items-center gap-4 p-3 rounded-2xl border transition-all active:scale-[0.98] ${playbackState.audioSource === track.url
                                                        ? "bg-[#22c55e]/10 border-[#22c55e]/30 shadow-[0_0_20px_rgba(30,215,96,0.1)]"
                                                        : "bg-white/5 border-transparent"
                                                    }`}
                                            >
                                                <div className="relative shrink-0">
                                                    <img src={track.thumbnail || "https://picsum.photos/100/100"} className="w-14 h-14 rounded-[0.9rem] object-cover" />
                                                    {playbackState.audioSource === track.url && isPlaying && (
                                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-[0.9rem] backdrop-blur-[2px]">
                                                            <div className="flex gap-0.5 items-end h-4">
                                                                <motion.div animate={{ height: [4, 12, 6, 14, 4] }} transition={{ repeat: Infinity, duration: 1.2 }} className="w-1 bg-[#22c55e] rounded-t" />
                                                                <motion.div animate={{ height: [10, 4, 16, 8, 10] }} transition={{ repeat: Infinity, duration: 0.9 }} className="w-1 bg-[#22c55e] rounded-t" />
                                                                <motion.div animate={{ height: [6, 14, 4, 12, 6] }} transition={{ repeat: Infinity, duration: 1.1 }} className="w-1 bg-[#22c55e] rounded-t" />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0 pr-2">
                                                    <h4 className={`text-[15px] font-bold truncate ${playbackState.audioSource === track.url ? "text-[#22c55e]" : "text-white"}`}>{track.title}</h4>
                                                    <p className="text-xs font-medium text-white/40 mt-1 truncate">{track.author || "Global Library"}</p>
                                                </div>
                                                <span className="text-[11px] font-bold text-white/30 shrink-0">
                                                    {track.durationSeconds && !isNaN(track.durationSeconds)
                                                        ? `${Math.floor(track.durationSeconds / 60)}:${(track.durationSeconds % 60).toString().padStart(2, '0')}`
                                                        : "--:--"}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* SEARCH TAB */}
                    {activeTab === "Search" && (
                        <motion.div
                            key="search"
                            initial={{ opacity: 0, scale: 0.96, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -10 }}
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            className="px-4 space-y-6 min-h-full origin-top"
                        >
                            <h1 className="text-3xl font-black tracking-tight mb-2">Search</h1>
                            <div className="relative group sticky top-0 z-10 pt-2 pb-4 bg-black">
                                <div className="absolute inset-y-0 top-2 bottom-4 left-4 flex items-center pointer-events-none">
                                    {uploading || isSearching ? (
                                        <PremiumLoader size="small" />
                                    ) : (
                                        <Search size={20} className="text-white/60" />
                                    )}
                                </div>
                                <input
                                    type="text"
                                    value={ytInput}
                                    onChange={(e) => setYtInput(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && handleYouTubeSearch()}
                                    placeholder="Artists, songs, or YouTube URLs"
                                    className="w-full bg-white/10 hover:bg-white-[0.15] border border-transparent rounded-[1.2rem] py-4 pl-12 pr-4 text-[15px] font-bold focus:outline-none focus:border-[#22c55e]/50 transition-all focus:bg-white/10"
                                />
                            </div>

                            <div className="space-y-4">
                                {isSearching ? (
                                    <div className="flex justify-center p-10"><PremiumLoader size="medium" /></div>
                                ) : searchResults.length > 0 ? (
                                    searchResults.map((video, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center gap-4 p-3 rounded-2xl bg-white/5 border border-white/5 active:scale-[0.98] transition-all cursor-pointer"
                                            onClick={() => handleYouTubeAdd(video.url, video.title, video.durationSeconds, video.duration)}
                                        >
                                            <div className="relative shrink-0">
                                                <img src={video.thumbnail} className="w-16 h-16 rounded-[0.9rem] object-cover" />
                                                <div className="absolute bottom-1 right-1 bg-black/80 backdrop-blur px-1.5 py-0.5 rounded text-[9px] font-bold">
                                                    {video.duration || "Live"}
                                                </div>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-[15px] font-bold truncate text-white/95 leading-tight">{video.title}</h4>
                                                <div className="flex items-center gap-1.5 mt-1">
                                                    <Youtube size={12} className="text-[#22c55e] shrink-0" />
                                                    <span className="text-xs font-medium text-white/50 truncate">{video.author}</span>
                                                </div>
                                            </div>
                                            <button className="p-2.5 bg-[#22c55e] rounded-full text-black shrink-0 shadow-lg active:scale-90 transition-transform">
                                                <Plus size={16} />
                                            </button>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-20 bg-gradient-to-b from-white/5 to-transparent rounded-3xl border border-white/5">
                                        <Youtube size={48} className="mx-auto text-white/10 mb-4" />
                                        <p className="text-sm font-bold text-white/40">Find tracks to add to the room</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {/* LIBRARY TAB */}
                    {activeTab === "Your Library" && (
                        <motion.div
                            key="library"
                            initial={{ opacity: 0, scale: 0.96, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -10 }}
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            className="px-4 space-y-8 min-h-full origin-top"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h1 className="text-3xl font-black tracking-tight">Library</h1>
                                <button 
                                    onClick={onCreatePlaylist}
                                    className="p-2 bg-white/10 rounded-full active:scale-95 transition-all"
                                    aria-label="Create playlist"
                                >
                                    <Plus size={20} />
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="group relative flex flex-col items-start justify-end p-5 rounded-3xl bg-gradient-to-br from-[#22c55e] to-[#0e4b24] aspect-square overflow-hidden shadow-lg active:scale-95 transition-all">
                                    <div className="absolute -right-4 -bottom-4 text-black/10 rotate-12">
                                        <Heart size={100} fill="currentColor" />
                                    </div>
                                    <h3 className="text-xl font-black text-white leading-tight">Liked<br />Songs</h3>
                                    <p className="text-xs font-bold text-white/70 mt-1">0 tracks</p>
                                </div>
                                <div 
                                    onClick={onCreatePlaylist}
                                    className="group relative flex flex-col items-center justify-center p-5 rounded-3xl bg-gradient-to-br from-[#22c55e]/10 to-transparent border border-white/10 hover:border-[#22c55e]/40 hover:from-[#22c55e]/20 aspect-square active:scale-95 transition-all cursor-pointer overflow-hidden"
                                >
                                    <div className="w-12 h-12 rounded-full bg-[#22c55e]/20 flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-[#22c55e]/30 transition-all duration-500 shadow-[0_0_15px_rgba(30,215,96,0.2)]">
                                        <Plus size={24} className="text-[#22c55e]" />
                                    </div>
                                    <h3 className="text-sm font-black uppercase tracking-widest text-white group-hover:text-[#22c55e] transition-colors">Add New</h3>
                                </div>

                                {/* User Playlists in Grid */}
                                {playlists.map(playlist => (
                                    <div 
                                        key={playlist._id}
                                        onClick={() => { setSelectedPlaylist?.(playlist); handlePlaylistClick(playlist); }}
                                        className="group relative flex flex-col items-start justify-end p-5 rounded-3xl bg-white/5 border border-white/5 aspect-square active:scale-95 transition-all overflow-hidden"
                                    >
                                        <div className="absolute top-3 right-3 flex gap-2 z-20">
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); handleTogglePlaylistPublic?.(playlist._id, !playlist.isPublic); }} 
                                                className="p-1.5 bg-black/50 rounded-full text-white/50 hover:text-white transition"
                                            >
                                                {playlist.isPublic ? <Globe size={14} /> : <Lock size={14} />}
                                            </button>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); handleDeletePlaylist?.(playlist._id); }} 
                                                className="p-1.5 bg-black/50 rounded-full text-green-500/50 hover:text-green-500 transition"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                        <h3 className="text-base font-bold text-white truncate w-full relative z-0">{playlist.name}</h3>
                                        <p className="text-[10px] font-bold text-white/40 relative z-0">{playlist.tracks?.length || 0} tracks</p>
                                        
                                        {/* Simple overlay for mobile active state */}
                                        <div className="absolute inset-0 bg-[#22c55e]/10 opacity-0 active:opacity-100 transition-opacity z-10" />
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-bold text-white">Local Uploads</h2>
                                    <button 
                                        onClick={handlePlaylistClick}
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#22c55e]/10 text-[#22c55e] font-bold text-[11px] uppercase tracking-wider active:bg-[#22c55e]/20 transition-all"
                                    >
                                        <FolderUp size={12} /> Import
                                    </button>
                                </div>
                                <div 
                                    onClick={handleUploadClick}
                                    className="text-center py-12 bg-white/5 rounded-3xl border border-dashed border-white/10 text-white/30 text-sm font-medium cursor-pointer hover:bg-white/[0.07] transition-colors"
                                >
                                    {audioSources.length === 0 ? "No local files synced. Tap to upload." : "Tap to add more tracks"}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* LIVE CHAT TAB */}
                    {activeTab === "Live Chat" && (
                        <motion.div
                            key="chat"
                            initial={{ opacity: 0, scale: 0.96, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -10 }}
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            className="min-h-full flex flex-col px-4 origin-top"
                        >
                            <h1 className="text-3xl font-black tracking-tight mb-6">Live Chat</h1>

                            {/* Messages Container */}
                            <div className="flex-1 space-y-5 pb-4">
                                {messages.length === 0 && (
                                    <div className="flex flex-col items-center justify-center opacity-40 py-20">
                                        <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
                                            <MessageCircle size={40} className="text-[#22c55e]" />
                                        </div>
                                        <p className="text-[15px] font-bold text-white text-center">Start the conversation</p>
                                        <p className="text-xs font-medium text-white/50 mt-1">Say hi to everyone in {roomCode}</p>
                                    </div>
                                )}
                                {messages.map((msg, idx) => {
                                    const isOwnMessage = msg.clientId === clientId;
                                    return (
                                        <div key={msg.id} className={`flex items-end gap-2.5 ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
                                            {!isOwnMessage && (
                                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-white/20 to-white/5 flex items-center justify-center text-white text-[10px] font-bold shrink-0 shadow-sm">
                                                    {msg.username?.[0]?.toUpperCase() || '?'}
                                                </div>
                                            )}
                                            <div className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'} max-w-[80%]`}>
                                                <div className="flex items-center gap-2 mb-1 px-1">
                                                    <span className={`text-[11px] font-bold ${msg.isAdmin ? 'text-[#22c55e]' : 'text-white/40'}`}>
                                                        {isOwnMessage ? 'You' : msg.username}
                                                    </span>
                                                </div>
                                                <div className={`px-4 py-3 text-[14px] leading-snug font-medium ${isOwnMessage ? 'bg-[#22c55e] text-black rounded-[1.2rem] rounded-br-sm shadow-md' : 'bg-[#2a2a2e] text-white rounded-[1.2rem] rounded-bl-sm border border-white/5'}`}>
                                                    {msg.message}
                                                </div>
                                                <div className="mt-1 px-1">
                                                    <span className="text-[9px] font-bold text-white/20">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={chatEndRef} />
                            </div>
                        </motion.div>
                    )}

                    {/* MEMBERS TAB */}
                    {activeTab === "Members" && (
                        <motion.div
                            key="members"
                            initial={{ opacity: 0, scale: 0.96, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -10 }}
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            className="px-4 space-y-8 min-h-full origin-top"
                        >
                            <h1 className="text-3xl font-black tracking-tight mb-2">Room Settings</h1>

                            {/* Joined Users Section */}
                            <div className="space-y-4">
                                <h2 className="text-[13px] font-bold tracking-widest text-white/40 uppercase">Connected ({listeners.length})</h2>
                                <div className="space-y-2">
                                    {listeners.map((u) => (
                                        <div key={u.clientId} className="flex items-center gap-3 bg-white/5 rounded-2xl p-3">
                                            <div className="relative shrink-0">
                                                <img src={`https://api.dicebear.com/7.x/notionists/svg?seed=${u.username || u.clientId}`} className="w-12 h-12 rounded-xl bg-white/10" />
                                                <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#22c55e] rounded-full border-[3px] border-black"></span>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[15px] font-bold truncate">{u.username || "Guest"}</span>
                                                    {u.isAdmin && <Crown size={14} className="text-[#f59e0b] shrink-0" />}
                                                </div>
                                                <p className="text-[11px] text-white/40 font-bold mt-0.5">{u.isAdmin ? 'Host' : 'Listener'}</p>
                                            </div>
                                            {u.clientId === clientId && <span className="bg-white/10 rounded-lg px-2.5 py-1 text-[10px] font-black uppercase">You</span>}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-10 flex flex-col items-center justify-center opacity-20 text-center px-10">
                                <Disc3 size={40} className="mb-4" />
                                <p className="text-xs font-bold uppercase tracking-widest">End of Room Settings</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* --- Fixed Floating Overlays --- */}

            {/* Chat Input Bar (Floating fixed above player bar specifically for Live Chat) */}
            <AnimatePresence>
                {activeTab === "Live Chat" && (
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 20, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className="fixed bottom-[164px] left-0 right-0 z-40 px-4 pointer-events-none"
                    >
                        <div className="bg-[#121214]/95 backdrop-blur-2xl border border-white/10 rounded-[1.5rem] px-3 py-2 pointer-events-auto shadow-2xl">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (chatInput.trim()) { sendMessage(chatInput); setChatInput(""); }
                                }}
                                className="flex items-center gap-2 relative bg-black/50 rounded-[1.2rem] px-2 py-1"
                            >
                                <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-white/40 hover:text-white transition-colors active:scale-90"><Smile size={20} /></button>
                                <input
                                    type="text"
                                    value={chatInput}
                                    onChange={(e) => setChatInput(e.target.value)}
                                    placeholder="Message room..."
                                    className="flex-1 bg-transparent border-none text-[15px] outline-none font-medium py-2.5 text-white placeholder:text-white/30"
                                />
                                <button type="submit" disabled={!chatInput.trim()} className="p-2.5 bg-[#22c55e] disabled:bg-white/10 disabled:opacity-50 text-black rounded-full shadow-lg transition-all active:scale-90"><Send size={16} className="-ml-0.5" /></button>

                                <AnimatePresence>
                                    {showEmojiPicker && (
                                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute bottom-full left-0 mb-3 p-3 bg-[#1a1a1e] border border-white/10 rounded-2xl grid grid-cols-6 gap-2 origin-bottom-left shadow-2xl">
                                            {emojis.slice(0, 18).map(e => <button type="button" key={e} onClick={() => insertEmoji(e)} className="text-xl hover:scale-125 transition-transform p-1">{e}</button>)}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Premium Mobile Player Pill (Floating) */}
            <div className="fixed bottom-[88px] left-0 right-0 z-50 px-3 pointer-events-none">
                <div className="bg-[#18181b]/80 backdrop-blur-[40px] border border-white/10 rounded-2xl p-2.5 flex items-center gap-3 shadow-[0_10px_40px_rgba(0,0,0,0.8)] pointer-events-auto relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent pointer-events-none" />
                    {/* Progress Indicator Background */}
                    {currentTrack && (
                        <div className="absolute top-0 left-0 bottom-0 bg-white/5 z-0" style={{ width: `${(uiPosition / (currentTrack?.durationSeconds || 1)) * 100}%` }} />
                    )}

                    <div className="relative group shrink-0 z-10 w-12 h-12">
                        <img
                            src={currentTrack?.thumbnail || "https://picsum.photos/100/100"}
                            className={`w-full h-full rounded-[0.6rem] object-cover border border-white/10 ${isPlaying ? 'animate-[spin_8s_linear_infinite]' : ''}`}
                            style={isPlaying ? { borderRadius: '50%' } : {}}
                        />
                        {isPlaying && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_10px_white]"></div>
                            </div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0 pr-1 z-10 flex flex-col justify-center">
                        <div className="flex items-center gap-2">
                            <h4 className="text-[13px] font-bold truncate text-white leading-tight">{currentTrack?.title || "No track playing"}</h4>
                        </div>
                        <p className="text-[11px] font-medium text-white/50 truncate mt-0.5">{currentTrack?.author || "Select a track to start"}</p>
                    </div>

                    <div className="flex items-center gap-1.5 pr-1 z-10 shrink-0">
                        {canControlPlay && (
                            <>
                                <button onClick={prevTrack} className="p-2 text-white/70 active:text-white active:scale-90 transition-all">
                                    <SkipBack size={20} fill="currentColor" />
                                </button>
                                <button
                                    onClick={() => togglePlayback()}
                                    className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center active:scale-90 transition-all shadow-lg"
                                >
                                    {isPlaying ? <Pause size={18} fill="black" /> : <Play size={18} fill="black" className="ml-1" />}
                                </button>
                                <button onClick={nextTrack} className="p-2 text-white/70 active:text-white active:scale-90 transition-all">
                                    <SkipForward size={20} fill="currentColor" />
                                </button>
                            </>
                        )}
                    </div>

                    {/* Bottom Progress Line */}
                    {currentTrack && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10 z-10">
                            <div className="h-full bg-white" style={{ width: `${(uiPosition / (currentTrack?.durationSeconds || 1)) * 100}%` }} />
                        </div>
                    )}
                </div>
            </div>

            <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#0a0a0c]/80 backdrop-blur-[30px] border-t border-white/5 h-[80px] pb-safe flex justify-around items-center px-2">
                <NavButton tab="Home" name="Home" icon={Home} activeTab={activeTab} setActiveTab={setActiveTab} />
                <NavButton tab="Search" name="Search" icon={Search} activeTab={activeTab} setActiveTab={setActiveTab} />
                <NavButton tab="Your Library" name="Library" icon={Library} activeTab={activeTab} setActiveTab={setActiveTab} />
                <NavButton tab="Live Chat" name="Live" icon={MessageCircle} activeTab={activeTab} setActiveTab={setActiveTab} hasUnread={hasUnreadChat} />
                <NavButton tab="Members" name="Room" icon={Users} activeTab={activeTab} setActiveTab={setActiveTab} />
            </div>

            {/* Playlist Preview Modal */}
            <AnimatePresence>
                {selectedPlaylist && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
                        onClick={() => setSelectedPlaylist(null)}
                    >
                        <motion.div
                            initial={{ y: "100%" }}
                            animate={{ y: 0 }}
                            exit={{ y: "100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full sm:w-full sm:max-w-md bg-[#121212] rounded-t-[2rem] sm:rounded-[2rem] overflow-hidden flex flex-col max-h-[85vh] border border-white/10 shadow-2xl"
                        >
                            {/* Header Image */}
                            <div className="relative h-48 sm:h-56 shrink-0 w-full">
                                {selectedPlaylist.thumbnail ? (
                                    <img src={selectedPlaylist.thumbnail} alt={selectedPlaylist.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-[#22c55e]/20 to-black/80" />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-[#121212] to-transparent" />
                                <div className="absolute top-4 right-4">
                                    <button onClick={() => setSelectedPlaylist(null)} className="p-2 bg-black/40 backdrop-blur-md rounded-full text-white/70 hover:text-white transition">
                                        <X size={20} />
                                    </button>
                                </div>
                                <div className="absolute bottom-4 left-6 right-6">
                                    <h2 className="text-2xl font-black text-white leading-tight drop-shadow-lg mb-1">{selectedPlaylist.name}</h2>
                                    <p className="text-white/60 text-sm font-medium">{selectedPlaylist.tracks?.length || 0} Tracks</p>
                                </div>
                            </div>
                            
                            {/* Tracks List */}
                            <div className="flex-1 overflow-y-auto px-2 py-2">
                                {selectedPlaylist.tracks && selectedPlaylist.tracks.length > 0 ? (
                                    selectedPlaylist.tracks.map((t, i) => {
                                        const trackData = t.trackId;
                                        return (
                                            <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors">
                                                <div className="w-8 flex justify-center text-white/40 font-medium text-sm">{i + 1}</div>
                                                {trackData?.thumbnail ? (
                                                    <img src={trackData.thumbnail} className="w-10 h-10 rounded object-cover" />
                                                ) : (
                                                    <div className="w-10 h-10 rounded bg-white/10 flex items-center justify-center"><Music size={16} className="text-white/40"/></div>
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-white font-medium text-sm truncate">{trackData?.title || 'Unknown Track'}</p>
                                                </div>
                                                {user?.id === selectedPlaylist.createdBy && handleRemoveTrack && (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleRemoveTrack(selectedPlaylist._id, t.trackId._id || t.trackId);
                                                        }}
                                                        className="p-2 text-white/40 hover:text-[#22c55e] transition-colors"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="p-8 text-center text-white/40 font-medium">No tracks available</div>
                                )}
                            </div>
                            
                            {/* Action Bar */}
                            <div className="p-4 bg-[#121212] border-t border-white/5 shrink-0 pb-safe flex gap-3 flex-col sm:flex-row">
                                <button 
                                    onClick={() => handlePlayPublicPlaylist(selectedPlaylist._id)}
                                    className="flex-1 py-4 rounded-2xl bg-[#22c55e] text-black font-bold text-lg active:scale-[0.98] transition-transform shadow-[0_0_20px_rgba(34,197,94,0.3)]"
                                >
                                    Add to Queue
                                </button>
                                {user?.id === selectedPlaylist.createdBy && handleAddTracksClick && (
                                    <button 
                                        onClick={() => handleAddTracksClick(selectedPlaylist)}
                                        className="flex-1 py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-lg active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
                                    >
                                        <Plus size={20} />
                                        Add Tracks
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <style jsx global>{`
                *::-webkit-scrollbar { display: none !important; }
                * { -ms-overflow-style: none !important; scrollbar-width: none !important; }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                .pb-safe { padding-bottom: max(16px, env(safe-area-inset-bottom)); }
                .pt-safe-top { padding-top: max(24px, env(safe-area-inset-top)); }
                input[type=range]::-webkit-slider-thumb {
                    appearance: none; height: 20px; width: 20px; border-radius: 50%;
                    background: white; cursor: pointer; box-shadow: 0 0 10px rgba(0,0,0,0.5); border: 4px solid #22c55e;
                }
            `}</style>
        </div>
    );
}

