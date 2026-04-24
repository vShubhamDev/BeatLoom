"use client";

import React, { useState, useCallback, useSyncExternalStore, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { 
    Copy, Check, Link2, Users, Music2, 
    Sparkles, ArrowRight, X
} from "lucide-react";

// Storage keys
const STORAGE_KEY_SETUP = "hasCompletedRoomSetup";

// Generate a random room code (5-6 characters, uppercase alphanumeric)
const generateRoomCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const length = 6; // Antigravity: Always 6 characters as requested
    let code = "";
    for (let i = 0; i < length; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
};

// Use useSyncExternalStore to safely check hydration
const emptySubscribe = () => () => {};
const useIsClient = () => {
    return useSyncExternalStore(
        emptySubscribe,
        () => true,  // Client value
        () => false  // Server value
    );
};

export default function RoomSetupModal({ 
    onComplete, 
    onSkip,
    existingRoomCode = null,
    onCreateRoom,
    onJoinRoom 
}) {
    const isClient = useIsClient();
    
    // Initialize state - start with closed to avoid hydration issues
    const [isOpen, setIsOpen] = useState(false);
    const [mode, setMode] = useState("create");
    const [roomCode, setRoomCode] = useState("");
    const [joinCode, setJoinCode] = useState("");
    const [copied, setCopied] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);
    const [qrEnlarged, setQrEnlarged] = useState(false);
    const [joinError, setJoinError] = useState("");

    // Check localStorage and initialize after client hydration
    useEffect(() => {
        if (!isClient) return;
        
        setIsOpen(true);
        const code = existingRoomCode || generateRoomCode();
        setRoomCode(code);
        
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isClient]); // Only run once when client mounts

    // Copy room code to clipboard
    const copyCode = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(roomCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error("Failed to copy:", err);
        }
    }, [roomCode]);

    // Copy share link to clipboard
    const copyShareLink = useCallback(async () => {
        const shareUrl = typeof window !== "undefined" 
            ? `${window.location.origin}/room/${roomCode}` 
            : `https://beatloom.com/room/${roomCode}`;
        try {
            await navigator.clipboard.writeText(shareUrl);
            setLinkCopied(true);
            setTimeout(() => setLinkCopied(false), 2000);
        } catch (err) {
            console.error("Failed to copy link:", err);
        }
    }, [roomCode]);

    // Validate join code
    const validateJoinCode = (code) => {
        const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
        return cleanCode.length === 6;
    };

    // Handle join code input
    const handleJoinCodeChange = (e) => {
        const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
        setJoinCode(value);
        setJoinError("");
    };

    // Handle join room
    const handleJoinRoom = () => {
        if (!validateJoinCode(joinCode)) {
            setJoinError("Room code must be 6 characters");
            return;
        }
        if (onJoinRoom) {
            onJoinRoom(joinCode);
        }
        completeSetup();
    };

    // Handle create room / get started
    const handleGetStarted = () => {
        if (mode === "create" && onCreateRoom) {
            onCreateRoom(roomCode);
        }
        completeSetup();
    };

    // Complete setup and close modal
    const completeSetup = () => {
        localStorage.setItem(STORAGE_KEY_SETUP, "true");
        setIsOpen(false);
        if (onComplete) {
            onComplete(mode === "create" ? roomCode : joinCode);
        }
    };

    // Handle skip
    const handleSkip = () => {
        localStorage.setItem(STORAGE_KEY_SETUP, "true");
        setIsOpen(false);
        if (onSkip) {
            onSkip();
        }
    };

    // Get share URL
    const getShareUrl = () => {
        return typeof window !== "undefined" 
            ? `${window.location.origin}/room/${roomCode}` 
            : `https://beatloom.com/room/${roomCode}`;
    };

    // Don't render until client-side and open
    if (!isClient || !isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100]"
                        onClick={handleSkip}
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
                        className="fixed inset-0 flex items-center justify-center z-[101] p-4"
                    >
                        <div 
                            className="bg-[#121212] flex flex-col border border-white/10 rounded-3xl w-full max-w-md max-h-[90vh] shadow-2xl overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Header */}
                            <div className="p-6 pb-4 border-b border-white/5">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                                        <span>ðŸŽµ</span>
                                        <span>Ready to Sync Your Music?</span>
                                    </h2>
                                </div>
                                <p className="text-white/50 text-sm mt-2">
                                    Create a room to sync music with friends or join an existing one
                                </p>
                            </div>

                            {/* Content */}
                            <div className="p-6 flex-1 overflow-y-auto">
                                {/* Mode Toggle */}
                                <div className="flex gap-2 mb-6 bg-white/5 p-1 rounded-xl">
                                    <button
                                        onClick={() => setMode("create")}
                                        className={`flex-1 py-2.5 px-4 rounded-lg font-medium text-sm transition-all ${
                                            mode === "create"
                                                ? "bg-[#22c55e] text-black"
                                                : "text-white/60 hover:text-white hover:bg-white/5"
                                        }`}
                                    >
                                        <span className="flex items-center justify-center gap-2">
                                            <Music2 size={16} />
                                            Create Room
                                        </span>
                                    </button>
                                    <button
                                        onClick={() => setMode("join")}
                                        className={`flex-1 py-2.5 px-4 rounded-lg font-medium text-sm transition-all ${
                                            mode === "join"
                                                ? "bg-[#22c55e] text-black"
                                                : "text-white/60 hover:text-white hover:bg-white/5"
                                        }`}
                                    >
                                        <span className="flex items-center justify-center gap-2">
                                            <Users size={16} />
                                            Join Room
                                        </span>
                                    </button>
                                </div>

                                <AnimatePresence mode="wait">
                                    {mode === "create" ? (
                                        <motion.div
                                            key="create"
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 20 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            {/* Room Code Display */}
                                            <div className="text-center mb-6">
                                                <p className="text-white/40 text-xs uppercase tracking-widest mb-3">
                                                    Your Room Code
                                                </p>
                                                <div className="relative inline-block w-full max-w-full overflow-hidden">
                                                    <div className="text-3xl md:text-4xl font-black text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20 rounded-2xl px-4 md:px-8 py-4 tracking-[0.2em] md:tracking-[0.3em] shadow-[0_0_40px_rgba(30,215,96,0.15)] flex justify-center w-full">
                                                        {roomCode}
                                                    </div>
                                                    <motion.div
                                                        initial={false}
                                                        animate={{ scale: copied ? [1, 1.2, 1] : 1 }}
                                                        className="absolute -top-2 -right-2"
                                                    >
                                                        <button
                                                            onClick={copyCode}
                                                            className="p-2 bg-[#1e1e1e] border border-white/10 rounded-full hover:bg-white/10 transition-colors"
                                                        >
                                                            {copied ? (
                                                                <Check size={14} className="text-[#22c55e]" />
                                                            ) : (
                                                                <Copy size={14} className="text-white/60" />
                                                            )}
                                                        </button>
                                                    </motion.div>
                                                </div>
                                            </div>

                                            {/* QR Code */}
                                            <div className="flex justify-center mb-6">
                                                <motion.div
                                                    whileHover={{ scale: 1.02 }}
                                                    onClick={() => setQrEnlarged(true)}
                                                    className="bg-white p-3 rounded-xl cursor-pointer shadow-lg hover:shadow-xl transition-shadow"
                                                >
                                                    <QRCodeSVG 
                                                        value={getShareUrl()} 
                                                        size={100}
                                                        level="H"
                                                        includeMargin={false}
                                                    />
                                                </motion.div>
                                            </div>

                                            {/* Share Link Button */}
                                            <button
                                                onClick={copyShareLink}
                                                className="w-full flex items-center justify-between p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all mb-4"
                                            >
                                                <span className="flex items-center gap-3">
                                                    <Link2 size={18} className="text-white/60" />
                                                    <span className="text-sm text-white/80">Copy Share Link</span>
                                                </span>
                                                {linkCopied ? (
                                                    <Check size={16} className="text-[#22c55e]" />
                                                ) : (
                                                    <Copy size={16} className="text-white/40" />
                                                )}
                                            </button>

                                            <p className="text-white/30 text-xs text-center">
                                                Share this code with friends to sync music across devices
                                            </p>
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="join"
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -20 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            {/* Join Code Input */}
                                            <div className="mb-6">
                                                <label className="block text-white/40 text-xs uppercase tracking-widest mb-3">
                                                    Enter Room Code
                                                </label>
                                                <input
                                                    type="text"
                                                    value={joinCode}
                                                    onChange={handleJoinCodeChange}
                                                    onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
                                                    placeholder="ABC123"
                                                    maxLength={6}
                                                    className="w-full text-center text-2xl md:text-3xl font-black tracking-[0.2em] md:tracking-[0.3em] uppercase bg-white/5 border border-white/10 rounded-2xl px-4 md:px-6 py-4 text-white placeholder:text-white/20 focus:outline-none focus:border-[#22c55e]/50 focus:ring-2 focus:ring-[#22c55e]/20 transition-all"
                                                    autoFocus
                                                />
                                                {joinError && (
                                                    <p className="text-[#22c55e] text-xs mt-2 text-center">
                                                        {joinError}
                                                    </p>
                                                )}
                                            </div>

                                            <button
                                                onClick={handleJoinRoom}
                                                disabled={joinCode.length !== 6}
                                                className="w-full py-3 bg-[#22c55e] hover:bg-[#22c55e]/90 disabled:bg-white/10 disabled:text-white/30 text-black font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                                            >
                                                <Users size={18} />
                                                Join Room
                                            </button>

                                            <p className="text-white/30 text-xs text-center mt-4">
                                                Ask your friend for their room code to join
                                            </p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Footer */}
                            <div className="p-6 pt-0 flex justify-end">
                                {mode === "create" && (
                                    <button
                                        onClick={handleGetStarted}
                                        className="flex items-center gap-2 px-6 py-2.5 bg-[#22c55e] hover:bg-[#22c55e]/90 text-black font-bold rounded-xl transition-all"
                                    >
                                        <Sparkles size={16} />
                                        Get Started
                                        <ArrowRight size={16} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>

                    {/* Enlarged QR Modal */}
                    <AnimatePresence>
                        {qrEnlarged && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 bg-black/90 flex items-center justify-center z-[102]"
                                onClick={() => setQrEnlarged(false)}
                            >
                                <motion.div
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.8, opacity: 0 }}
                                    className="bg-white p-6 rounded-2xl shadow-2xl"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <QRCodeSVG 
                                        value={getShareUrl()} 
                                        size={280}
                                        level="H"
                                        includeMargin={true}
                                    />
                                    <p className="text-center text-gray-600 mt-4 font-mono font-bold text-lg">
                                        {roomCode}
                                    </p>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </>
            )}
        </AnimatePresence>
    );
}

// Export storage key for external use
export { STORAGE_KEY_SETUP };
