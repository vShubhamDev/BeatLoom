"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sphere, MeshDistortMaterial, Points, PointMaterial } from "@react-three/drei";
import * as THREE from "three";
import {
    AudioWaveform, Bell, ChevronLeft, ChevronRight, CirclePlay,
    CloudUpload, Copy, Crown, Disc3, Grid2x2, Headphones, Home,
    LayoutDashboard, Library, Link2, Mic2, MessageCircle,
    MonitorSpeaker, MoreVertical, Music, Music4, Pause,
    Play, Plus, Repeat, Search, Send, Settings,
    Settings2, Shuffle, SkipBack, SkipForward, Smile,
    Upload, Users, Volume2, VolumeX, Waves, Youtube, FolderUp,
    Sparkles, Zap, Smartphone, ExternalLink, ChevronsUpDown,
    BadgeCheck, CreditCard, LogOut, QrCode, Menu, X, Heart, ListMusic, Globe, Lock
} from "lucide-react";

import { useRoomSession } from "../../../hooks/useRoomSession";
import { Player } from "../../../components/Player"; // NEW: Slim Spotify-like player
import { FastQRCode } from "../../../components/FastQRCode";
import { useSyncStore } from "../../../lib/syncStore";
import { getApiUrl } from "../../../lib/config";
import UserList from "../../../components/UserList";
import MyLibrary from "../../../components/MyLibrary";
import MobileRoom from "./MobileRoom";
import PremiumLoader from "../../../components/ui/PremiumLoader";
import "./dashboard.css";

// --- 3D Background Component ---
function BackgroundOrbs() {
    return (
        <div className="fixed inset-0 pointer-events-none z-0">
            <Canvas camera={{ position: [0, 0, 5], fov: 75 }}>
                <Suspense fallback={null}>
                    <ambientLight intensity={0.5} />
                    <pointLight position={[10, 10, 10]} intensity={1} color="#22c55e" />
                    <pointLight position={[-10, -10, -10]} intensity={0.5} color="#1db954" />

                    <Float speed={2} rotationIntensity={1} floatIntensity={2}>
                        <Sphere args={[1, 32, 32]} position={[4, 2, -2]}>
                            <MeshDistortMaterial
                                color="#22c55e"
                                speed={4}
                                distort={0.4}
                                radius={1}
                                opacity={0.15}
                                transparent
                            />
                        </Sphere>
                    </Float>

                    <Float speed={1.5} rotationIntensity={0.5} floatIntensity={1.5}>
                        <Sphere args={[0.8, 32, 32]} position={[-5, -3, -1]}>
                            <MeshDistortMaterial
                                color="#1db954"
                                speed={3}
                                distort={0.3}
                                radius={1}
                                opacity={0.1}
                                transparent
                            />
                        </Sphere>
                    </Float>

                    <StarField />
                </Suspense>
            </Canvas>
        </div>
    );
}

function StarField() {
    const pointsRef = useRef();
    const [points] = useState(() => {
        const p = new Float32Array(3000);
        for (let i = 0; i < 3000; i++) p[i] = (Math.random() - 0.5) * 20;
        return p;
    });

    useFrame((state) => {
        if (pointsRef.current) {
            const time = performance.now() / 1000;
            pointsRef.current.rotation.y = time * 0.05;
            pointsRef.current.rotation.x = time * 0.02;
        }
    });

    return (
        <Points ref={pointsRef} positions={points} stride={3} frustumCulled={false}>
            <PointMaterial
                transparent
                color="#555"
                size={0.03}
                sizeAttenuation={true}
                depthWrite={false}
                opacity={0.4}
            />
        </Points>
    );
}

import { useParams } from "next/navigation";

// --- Main Dashboard Page ---
export default function DashboardPage() {
    const params = useParams();
    const routerRoomId = params?.roomId || "BLM247";
    const [user, setUser] = useState(null);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [clientId, setClientId] = useState("default-client");
    const [mounted, setMounted] = useState(false);

    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    useEffect(() => {
        // Initialize Browser Autoplay Policy Manager
        import("../../../lib/audioContextManager").then(({ setupAudioPolicy }) => {
            setupAudioPolicy();
        });

        const fetchMe = async () => {
            try {
                const { getApiUrl } = await import("../../../lib/config.js");
                const apiUrl = getApiUrl();
                const token = localStorage.getItem("token") || "";
                const response = await fetch(`${apiUrl}/api/auth/me`, {
                    headers: { "Authorization": `Bearer ${token}` },
                    credentials: "include"
                });

                if (response.ok) {
                    const data = await response.json();
                    setUser(data.user);
                    setClientId(data.user._id);
                    // Fetch playlists once user is loaded
                    fetchPlaylists(apiUrl, token);
                } else {
                    let storedId = sessionStorage.getItem("beatloom_client_id");
                    if (!storedId) {
                        storedId = "client-" + Math.random().toString(36).substring(7);
                        sessionStorage.setItem("beatloom_client_id", storedId);
                    }
                    setClientId(storedId);
                }
            } catch (e) {
                console.error("Auth check failed", e);
                let storedId = sessionStorage.getItem("beatloom_client_id");
                if (!storedId) {
                    storedId = "client-" + Math.random().toString(36).substring(7);
                    sessionStorage.setItem("beatloom_client_id", storedId);
                }
                setClientId(storedId);
            } finally {
                setIsCheckingAuth(false);
                setMounted(true);
            }
        };

        const fetchPublicPlaylists = async (apiUrl) => {
            setIsLoadingPublicPlaylists(true);
            try {
                const res = await fetch(`${apiUrl}/api/playlists/public`);
                const data = await res.json();
                if (data.success) {
                    setPublicPlaylists(data.playlists);
                }
            } catch (error) {
                console.error("Failed to fetch public playlists", error);
            } finally {
                setIsLoadingPublicPlaylists(false);
            }
        };

        const fetchPlaylists = async (apiUrl, token) => {
            if (!token) return;
            setIsLoadingPlaylists(true);
            try {
                const res = await fetch(`${apiUrl}/api/playlists`, {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                const data = await res.json();
                if (data.success) {
                    setPlaylists(data.playlists);
                }
            } catch (error) {
                console.error("Failed to fetch playlists", error);
            } finally {
                setIsLoadingPlaylists(false);
            }
        };

        fetchMe();
        import("../../../lib/config.js").then(({ getApiUrl }) => {
            fetchPublicPlaylists(getApiUrl());
        });
    }, []);

    const [ytInput, setYtInput] = useState("");
    const [uploading, setUploading] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);
    const [activeItem, setActiveItem] = useState("Home");
    const [currentView, setCurrentView] = useState("Home");
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isShareOpen, setIsShareOpen] = useState(false);
    const [isQROpen, setIsQROpen] = useState(false);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [uploadFeedback, setUploadFeedback] = useState("");
    const [qrDataUrl, setQrDataUrl] = useState("");
    const [playlists, setPlaylists] = useState([]);
    const [isLoadingPlaylists, setIsLoadingPlaylists] = useState(false);
    const [publicPlaylists, setPublicPlaylists] = useState([]);
    const [isLoadingPublicPlaylists, setIsLoadingPublicPlaylists] = useState(false);
    const [viewingPlaylist, setViewingPlaylist] = useState(null);
    const [selectedPlaylist, setSelectedPlaylist] = useState(null);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isAddQueueModalOpen, setIsAddQueueModalOpen] = useState(false);
    const [createModalFiles, setCreateModalFiles] = useState(null);
    const [createPlaylistType, setCreatePlaylistType] = useState("create"); // "create" or "import"
    const [newPlaylistName, setNewPlaylistName] = useState("");
    const [newPlaylistPublic, setNewPlaylistPublic] = useState(false);

    // Add to Playlist modal state
    const [isAddToPlaylistModalOpen, setIsAddToPlaylistModalOpen] = useState(false);
    const [trackToAdd, setTrackToAdd] = useState(null); // Track being added to playlist

    // Edit Playlist modal state
    const [isEditPlaylistModalOpen, setIsEditPlaylistModalOpen] = useState(false);
    const [editPlaylistName, setEditPlaylistName] = useState("");
    const [editPlaylistDescription, setEditPlaylistDescription] = useState("");

    const isDraggingVolume = useRef(false);
    const [sliderVolume, setSliderVolume] = useState(0.7);
    const [hasUnreadChat, setHasUnreadChat] = useState(false);
    const lastMessageCountRef = useRef(0);


    const fileInputRef = useRef(null);
    const playlistInputRef = useRef(null);
    const addTracksToPlaylistRef = useRef(null);
    const roomCode = routerRoomId;

    const handleCopyQR = async () => {
        if (!qrDataUrl) return;
        try {
            // Convert dataURL to Blob
            const response = await fetch(qrDataUrl);
            const blob = await response.blob();
            // Try to use modern Clipboard API for images
            if (navigator.clipboard && window.ClipboardItem) {
                await navigator.clipboard.write([
                    new ClipboardItem({
                        [blob.type]: blob
                    })
                ]);
            } else {
                throw new Error("Clipboard API not available");
            }
        } catch (err) {
            console.warn("Clipboard Image API failed, downloading instead:", err);
            const link = document.createElement("a");
            link.href = qrDataUrl;
            link.download = `beatloom-qr-${roomCode}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    useEffect(() => {
        if (roomCode) {
            localStorage.setItem("sessionId", roomCode);
        }
    }, [roomCode]);

    const {
        socket,
        isConnected,
        audioSources,
        playbackState,
        globalVolume,
        listeners,
        messages,
        sendMessage,
        ntpStats,
        playQueue,
        loadTrack,
        pausePlayback,
        resumePlayback,
        updateGlobalVolume, // Sync volume for everyone
        isShuffle,
        isRepeat,
        toggleShuffle,
        toggleRepeat,
        nextTrack,
        prevTrack,
        seekTo,
        // CHANGE: Added permissions from server
        permissions,
        updatePermissions,
    } = useRoomSession({
        roomId: roomCode,
        clientId,
        username: user?.fullName || "Guest",
    });

    useEffect(() => {
        if (messages?.length > lastMessageCountRef.current) {
            if (activeItem !== "Live Chat") {
                setHasUnreadChat(true);
            }
        }
        lastMessageCountRef.current = messages?.length || 0;

        if (activeItem === "Live Chat") {
            setHasUnreadChat(false);
        }
    }, [messages, activeItem]);


    useEffect(() => {
        if (!isDraggingVolume.current) {
            setSliderVolume(globalVolume);
        }
    }, [globalVolume]);

    const isHost = listeners.find(u => u.clientId === clientId)?.isAdmin;
    const canControlPlay = isHost || permissions?.playControl === 'everyone';

    const [chatInput, setChatInput] = useState("");
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const chatEndRef = useRef(null);
    const [floatingReactions, setFloatingReactions] = useState([]);
    const [showReactionPanel, setShowReactionPanel] = useState(false);
    const [showVolumeSlider, setShowVolumeSlider] = useState(false);

    // CHANGE: Room Permissions State - synced from server
    // Server enforces pauseControl: 'everyone' always
    const [roomPermissions, setRoomPermissions] = useState({
        playControl: 'admin',
        pauseControl: 'everyone',  // Always everyone (enforced by server)
        seekControl: 'admin',
        skipControl: 'admin'
    });

    // CHANGE: Sync local permissions state with server permissions
    useEffect(() => {
        if (permissions) {
            setRoomPermissions(permissions);
        }
    }, [permissions]);

    const emojis = ["👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "👏"];


    const insertEmoji = (emoji) => {
        setChatInput(prev => prev + emoji);
        setShowEmojiPicker(false);
    };

    // Launch a floating emoji reaction burst
    const launchReaction = (emoji) => {
        if (socket) {
            socket.emit("send_reaction", { roomId: roomCode, emoji });
        } else {
            // Fallback for local testing if socket not ready
            const id = Date.now() + Math.random();
            const left = 30 + Math.random() * 40;
            setFloatingReactions(prev => [...prev, { id, emoji, left, username: user?.fullName || "You" }]);
            setTimeout(() => {
                setFloatingReactions(prev => prev.filter(r => r.id !== id));
            }, 2800);
        }
        setShowReactionPanel(false);
    };

    useEffect(() => {
        if (!socket) return;

        const handleNewReaction = ({ emoji, username }) => {
            const id = Date.now() + Math.random();
            const left = 30 + Math.random() * 40;
            setFloatingReactions(prev => [...prev, { id, emoji, left, username }]);
            setTimeout(() => {
                setFloatingReactions(prev => prev.filter(r => r.id !== id));
            }, 2800);
        };

        socket.on("new_reaction", handleNewReaction);

        return () => {
            socket.off("new_reaction", handleNewReaction);
        };
    }, [socket]);

    // Permission helper
    const updatePermission = (control, value) => {
        setRoomPermissions(prev => ({ ...prev, [control]: value }));
    };

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (currentView === "Live Chat" || currentView === "Members") scrollToBottom();
    }, [messages, currentView]);



    const isPlaying = playbackState.type === "playing";
    const currentTrack = audioSources?.find(s => s.url === playbackState.audioSource) || null;

    const getEffectiveOffset = useSyncStore(state => state.getEffectiveOffset);
    const [uiPosition, setUiPosition] = useState(0);

    useEffect(() => {
        let animationFrameId;
        const tick = () => {
            if (playbackState.type === "playing" && playbackState.serverTimeToExecute > 0) {
                const effectiveOffset = getEffectiveOffset();
                const now = Date.now() + effectiveOffset;
                const elapsedSincePlay = (now - playbackState.serverTimeToExecute) / 1000;
                let currentPos = (playbackState.trackPositionSeconds || 0) + elapsedSincePlay;
                
                // --- FIX: Cap at duration to avoid 7000s issue ---
                const duration = currentTrack?.durationSeconds || 0;
                if (duration > 0 && currentPos > duration) {
                    currentPos = duration;
                }
                
                if (currentPos < 0) currentPos = 0;
                setUiPosition(currentPos);
            } else {
                setUiPosition(playbackState.trackPositionSeconds || 0);
            }
            animationFrameId = requestAnimationFrame(tick);
        };
        tick();
        return () => cancelAnimationFrame(animationFrameId);
    }, [playbackState, getEffectiveOffset]);

    // CHANGE: Fixed togglePlayback to resume from current position instead of restarting
    const togglePlayback = () => {
        if (!hasInteracted) setHasInteracted(true);
        if (isPlaying) {
            pausePlayback();
        } else {
            // If we have a current track, resume from current position
            // Otherwise start from beginning of queue
            if (playbackState.audioSource) {
                resumePlayback();
            } else {
                playQueue();
            }
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handlePlaylistClick = () => {
        playlistInputRef.current?.click();
    };

    const uploadLocalFiles = async (files, playlistName = null, isPublic = false, playlistId = null) => {
        const audioFiles = Array.from(files || []).filter((file) => file.type.startsWith("audio/"));
        if (!audioFiles.length) {
            setUploadFeedback("No audio files were selected.");
            return;
        }

        setUploading(true);
        setUploadFeedback(`Uploading ${audioFiles.length} audio file${audioFiles.length > 1 ? "s" : ""}...`);

        try {
            const formData = new FormData();
            for (const file of audioFiles) {
                formData.append("audio", file);
            }
            formData.append("roomId", roomCode);
            if (playlistId) {
                formData.append("playlistId", playlistId);
            } else if (playlistName) {
                formData.append("playlistName", playlistName);
                formData.append("isPublic", isPublic ? "true" : "false");
            }

            const socketUrl = getApiUrl();
            const token = localStorage.getItem('token');
            const res = await fetch(`${socketUrl}/upload`, {
                method: "POST",
                headers: token ? { "Authorization": `Bearer ${token}` } : {},
                body: formData
            });
            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.message || "Upload failed");
            }

            const uploadedCount = Array.isArray(data.files) ? data.files.length : audioFiles.length;
            setUploadFeedback(`${uploadedCount} track${uploadedCount > 1 ? "s" : ""} added to My Library${playlistName ? ` and playlist "${playlistName}"` : ""}.`);

            // Refresh playlists if one was created or updated
            if (playlistName || playlistId) {
                const apiUrl = getApiUrl();
                const token = localStorage.getItem("token");
                fetch(`${apiUrl}/api/playlists`, {
                    headers: { "Authorization": `Bearer ${token}` }
                }).then(r => r.json()).then(d => {
                    if (d.success) {
                        setPlaylists(d.playlists);
                        if (playlistId) {
                            const updatedPlaylist = d.playlists.find(p => p._id === playlistId);
                            if (updatedPlaylist) setSelectedPlaylist(updatedPlaylist);
                        }
                    }
                });
            }

            if (!playlistId) {
                setCurrentView("Your Library");
                setActiveItem("Your Library");
            }
        } catch (error) {
            console.error("Upload failed", error);
            setUploadFeedback(error.message || "Upload failed");
        } finally {
            setUploading(false);
        }
    };

    // Create an empty playlist (no files) via the API
    const createEmptyPlaylist = async (name, isPublic = false) => {
        if (!name?.trim()) return;
        try {
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token");
            const res = await fetch(`${apiUrl}/api/playlists`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name: name.trim(), isPublic })
            });
            const data = await res.json();
            if (data.success) {
                setPlaylists(prev => [data.playlist, ...prev]);
                setCurrentView("Your Library");
                setActiveItem("Your Library");
                setSelectedPlaylist(data.playlist);
            } else {
                console.error("Create playlist failed:", data.message);
                alert(data.message || "Failed to create playlist");
            }
        } catch (error) {
            console.error("Create playlist error:", error);
        }
    };

    const handlePlaylistChange = async (e) => {
        const files = e.target.files;
        if (!files.length) return;

        const firstFilePath = files[0].webkitRelativePath;
        let folderName = firstFilePath ? firstFilePath.split('/')[0] : "New Playlist";
        
        setNewPlaylistName(folderName);
        setCreateModalFiles(files);
        setCreatePlaylistType("import");
        setIsCreateModalOpen(true);
        e.target.value = null;
    };

    const handleFileChange = async (e) => {
        const files = e.target.files;
        if (!files.length) return;

        setNewPlaylistName("New Tracks");
        setCreateModalFiles(files);
        setCreatePlaylistType("create");
        setIsCreateModalOpen(true);
        e.target.value = null;
    };

    const handleAddTracksChange = async (e) => {
        const files = e.target.files;
        if (!files.length || !selectedPlaylist) return;
        uploadLocalFiles(files, null, false, selectedPlaylist._id);
        e.target.value = null;
    };

    const handleAddTracksClick = () => {
        addTracksToPlaylistRef.current?.click();
    };

    const handleRemoveTrack = async (playlistId, trackId) => {
        try {
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token");
            const res = await fetch(`${apiUrl}/api/playlists/${playlistId}/tracks/${trackId}`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok && data.success) {
                setSelectedPlaylist(data.playlist);
                setPlaylists(prev => prev.map(p => p._id === data.playlist._id ? data.playlist : p));
            } else {
                console.error("Failed to remove track", data.message);
            }
        } catch (error) {
            console.error("Remove track error", error);
        }
    };

    const handlePlayPublicPlaylist = async (playlistId) => {
        try {
            const { getApiUrl } = await import("../../../lib/config.js");
            const socketUrl = getApiUrl();
            const res = await fetch(`${socketUrl}/api/playlists/${playlistId}/add_to_room`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ roomId: roomCode })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                console.log("Added playlist to room", data);
                setSelectedPlaylist(null); // Close the modal
            }
        } catch (error) {
            console.error("Failed to play public playlist", error);
        }
    };

    const handleDeleteTrackFromPlaylist = async (playlistId, trackId) => {
        try {
            const socketUrl = getApiUrl();
            const token = localStorage.getItem("token");
            const res = await fetch(`${socketUrl}/api/playlists/${playlistId}/tracks/${trackId}`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setViewingPlaylist(data.playlist);
                setPlaylists(prev => prev.map(p => p._id === playlistId ? data.playlist : p));
            }
        } catch (error) {
            console.error("Failed to delete track", error);
        }
    };

    const handleDeletePlaylist = async (playlistId) => {
        if (!window.confirm("Are you sure you want to delete this playlist?")) return;
        try {
            const socketUrl = getApiUrl();
            const token = localStorage.getItem("token");
            const res = await fetch(`${socketUrl}/api/playlists/${playlistId}`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.success) {
                setPlaylists(prev => prev.filter(p => p._id !== playlistId));
                setViewingPlaylist(null);
            }
        } catch (error) {
            console.error("Failed to delete playlist", error);
        }
    };

    const handleTogglePlaylistPublic = async (playlistId, isPublic) => {
        try {
            const socketUrl = getApiUrl();
            const token = localStorage.getItem("token");
            const res = await fetch(`${socketUrl}/api/playlists/${playlistId}`, {
                method: "PATCH",
                headers: { 
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ isPublic })
            });
            const data = await res.json();
            if (data.success) {
                setViewingPlaylist(data.playlist);
                setPlaylists(prev => prev.map(p => p._id === playlistId ? data.playlist : p));
            }
        } catch (error) {
            console.error("Failed to update playlist", error);
        }
    };

    /**
     * Add a single track to a playlist
     * Opens modal to select which playlist to add to
     */
    const openAddToPlaylistModal = (trackData) => {
        setTrackToAdd(trackData);
        setIsAddToPlaylistModalOpen(true);
    };

    /**
     * Perform the actual add track to playlist API call
     */
    const performAddTrackToPlaylist = async (playlistId) => {
        if (!trackToAdd) return;

        try {
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token");

            // First, create/find the track in the database
            const trackRes = await fetch(`${apiUrl}/api/tracks/find-or-create`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    title: trackToAdd.title,
                    url: trackToAdd.url,
                    type: trackToAdd.type || 'youtube-proxy',
                    duration: trackToAdd.durationSeconds || 0,
                    videoId: trackToAdd.videoId,
                    thumbnail: trackToAdd.thumbnail
                })
            });

            const trackResult = await trackRes.json();
            if (!trackRes.ok || !trackResult.success) {
                throw new Error(trackResult.message || "Failed to prepare track");
            }

            // Now add the track to the playlist
            const res = await fetch(`${apiUrl}/api/playlists/${playlistId}/tracks`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ trackId: trackResult.track._id })
            });

            const data = await res.json();
            if (data.success) {
                setPlaylists(prev => prev.map(p => p._id === playlistId ? data.playlist : p));
                if (viewingPlaylist?._id === playlistId) {
                    setViewingPlaylist(data.playlist);
                }
                alert("Track added to playlist!");
            } else {
                alert(data.message || "Failed to add track");
            }
        } catch (error) {
            console.error("Failed to add track to playlist", error);
            alert("Failed to add track to playlist");
        }
    };

    /**
     * Open edit playlist modal with current data
     */
    const openEditPlaylistModal = () => {
        if (!viewingPlaylist) return;
        setEditPlaylistName(viewingPlaylist.name || "");
        setEditPlaylistDescription(viewingPlaylist.description || "");
        setIsEditPlaylistModalOpen(true);
    };

    /**
     * Save edited playlist name and description
     */
    const handleSavePlaylistEdit = async () => {
        if (!viewingPlaylist) return;
        if (!editPlaylistName.trim()) {
            alert("Playlist name is required");
            return;
        }

        try {
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token");

            const res = await fetch(`${apiUrl}/api/playlists/${viewingPlaylist._id}`, {
                method: "PATCH",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: editPlaylistName.trim(),
                    description: editPlaylistDescription.trim()
                })
            });

            const data = await res.json();
            if (data.success) {
                setViewingPlaylist(data.playlist);
                setPlaylists(prev => prev.map(p => p._id === viewingPlaylist._id ? data.playlist : p));
                setIsEditPlaylistModalOpen(false);
                setEditPlaylistName("");
                setEditPlaylistDescription("");
            } else {
                alert(data.message || "Failed to update playlist");
            }
        } catch (error) {
            console.error("Failed to edit playlist", error);
            alert("Failed to update playlist");
        }
    };

    /**
     * Add all current room queue tracks to a playlist
     * Issue Fix #1: Save room tracks to playlist functionality
     * Sends audioSources array to backend which finds/creates Track docs and adds to playlist
     */
    const handleAddRoomQueueToPlaylist = async (playlistId) => {
        if (!audioSources || audioSources.length === 0) {
            alert("Room queue is empty");
            return;
        }
        
        try {
            const apiUrl = getApiUrl();
            const token = localStorage.getItem("token");
            
            // Send room tracks to be saved to playlist
            // Backend will find/create Track documents and add them to the playlist
            const res = await fetch(`${apiUrl}/api/playlists/${playlistId}/add_room`, {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ 
                    roomId: roomCode,
                    roomTracks: audioSources 
                })
            });
            
            const data = await res.json();
            if (res.ok && data.success) {
                // Refresh playlists to show updated track count
                const refreshRes = await fetch(`${apiUrl}/api/playlists`, {
                    headers: { "Authorization": `Bearer ${token}` }
                });
                const refreshData = await refreshRes.json();
                if (refreshData.success) {
                    setPlaylists(refreshData.playlists);
                }
                alert(`Added ${data.added} tracks to playlist! (${data.skipped} duplicates skipped)`);
            } else {
                alert(data.message || "Failed to add tracks to playlist");
            }
        } catch (error) {
            console.error("Failed to add queue to playlist", error);
            alert("Network error while adding tracks");
        }
    };

    const handleShowAddQueueModal = () => {
        setIsAddQueueModalOpen(true);
    };

    const handleYouTubeAdd = async (urlOverride, titleOverride, durationSeconds, durationStr) => {
        const urlToUse = typeof urlOverride === 'string' ? urlOverride : ytInput;
        if (!urlToUse) return;
        setUploading(true);
        try {
            const socketUrl = getApiUrl();
            const res = await fetch(`${socketUrl}/youtube/add`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    url: urlToUse,
                    providedTitle: typeof titleOverride === 'string' ? titleOverride : undefined,
                    providedDuration: durationSeconds,
                    providedDurationStr: durationStr,
                    roomId: roomCode
                })
            });
            if (res.ok) {
                const data = await res.json();
                setYtInput("");
                setSearchResults([]);
                setCurrentView("Home");
                setActiveItem("Home");

                // Automatically set this newly added track as the current audio without starting playback
                if (data.url) {
                    loadTrack(data.url);
                }
            }
        } catch (error) {
            console.error("YouTube error", error);
        } finally {
            setUploading(false);
            setIsSearching(false);
        }
    };

    const handleYouTubeSearch = async () => {
        if (!ytInput) return;

        // If it's a URL, just add it
        const isUrl = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^"&?\/\s]{11})/.test(ytInput);
        if (isUrl) {
            return handleYouTubeAdd();
        }

        setIsSearching(true);
        setCurrentView("Search");
        setActiveItem("Search");
        try {
            const socketUrl = getApiUrl();
            const res = await fetch(`${socketUrl}/youtube/search?q=${encodeURIComponent(ytInput)}`);
            const data = await res.json();
            if (data.success) {
                const arr = data.videos || [];
                // API se aane wale videos filter karein (Sirf > 60 seconds wale ya 0 mtlb Live show honge)
                const filteredVids = arr.filter(v => typeof v.durationSeconds !== "number" || v.durationSeconds >= 60 || v.durationSeconds === 0);
                setSearchResults(filteredVids);
            }
        } catch (error) {
            console.error("YouTube search error", error);
        } finally {
            setIsSearching(false);
        }
    };

    const formatTime = (time) => {
        if (!time || isNaN(time)) return "0:00";
        const mins = Math.floor(time / 60);
        const secs = Math.floor(time % 60);
        return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
    };

    if (isCheckingAuth) return <PremiumLoader fullScreen />;

    return (
        <div className="dashboard_root relative">
            <BackgroundOrbs />

            {/* Tap to Join Overlay (Browser Autoplay Unlocker) */}
            <AnimatePresence>
                {!hasInteracted && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#09090b]/60 backdrop-blur-md cursor-pointer"
                        onClick={() => setHasInteracted(true)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="text-center p-8 rounded-3xl border border-white/10 bg-[#121214] shadow-2xl max-w-sm"
                        >
                            <div className="w-16 h-16 bg-[#22c55e]/20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Headphones className="text-[#22c55e] w-8 h-8" />
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-2">Ready to listen?</h2>
                            <p className="text-white/60 mb-8 text-sm">
                                Tap anywhere to unlock audio and join the synchronized playback session.
                            </p>
                            <button className="w-full py-4 bg-[#22c55e] text-black font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-[#22c55e]/20">
                                JOIN SESSION
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {isMobile ? (
                <MobileRoom
                    roomCode={roomCode}
                    clientId={clientId}
                    user={user}
                    audioSources={audioSources}
                    playbackState={playbackState}
                    listeners={listeners}
                    messages={messages}
                    sendMessage={sendMessage}
                    ntpStats={ntpStats}
                    playQueue={playQueue}
                    togglePlayback={togglePlayback}
                    isPlaying={isPlaying}
                    currentTrack={currentTrack}
                    uiPosition={uiPosition}
                    permissions={permissions}
                    globalVolume={globalVolume}
                    updateGlobalVolume={updateGlobalVolume}
                    ytInput={ytInput}
                    setYtInput={setYtInput}
                    handleYouTubeSearch={handleYouTubeSearch}
                    handleYouTubeAdd={handleYouTubeAdd}
                    uploading={uploading}
                    isSearching={isSearching}
                    searchResults={searchResults}
                    isHost={isHost}
                    roomPermissions={roomPermissions}
                    emojis={emojis}
                    canControlPlay={canControlPlay}
                    nextTrack={nextTrack}
                    prevTrack={prevTrack}
                    toggleShuffle={toggleShuffle}
                    toggleRepeat={toggleRepeat}
                    updatePermissions={updatePermissions}
                    mounted={mounted}
                    qrDataUrl={qrDataUrl}
                    handleCopyQR={handleCopyQR}
                    sliderVolume={sliderVolume}
                    setSliderVolume={setSliderVolume}
                    isDraggingVolume={isDraggingVolume}
                    hasUnreadChat={hasUnreadChat}
                    isQROpen={isQROpen}
                    setIsQROpen={setIsQROpen}
                    isProfileOpen={isProfileOpen}
                    setIsProfileOpen={setIsProfileOpen}
                    setQrDataUrl={setQrDataUrl}
                    handleUploadClick={handleUploadClick}
                    handlePlaylistClick={handlePlaylistClick}
                    playlists={playlists}
                    isLoadingPlaylists={isLoadingPlaylists}
                    publicPlaylists={publicPlaylists}
                    isLoadingPublicPlaylists={isLoadingPublicPlaylists}
                    handlePlayPublicPlaylist={handlePlayPublicPlaylist}
                    handleTogglePlaylistPublic={handleTogglePlaylistPublic}
                    handleDeletePlaylist={handleDeletePlaylist}
                    selectedPlaylist={selectedPlaylist}
                    setSelectedPlaylist={setSelectedPlaylist}
                    handleAddTracksClick={handleAddTracksClick}
                    handleRemoveTrack={handleRemoveTrack}
                    onCreatePlaylist={() => {
                        setNewPlaylistName("");
                        setNewPlaylistPublic(false);
                        setCreateModalFiles(null);
                        setCreatePlaylistType("create");
                        setIsCreateModalOpen(true);
                    }}
                />
            ) : (
                <>

            {/* Floating Emoji Reactions Overlay */}
            <div className="fixed inset-0 pointer-events-none z-[999] overflow-hidden">
                <AnimatePresence>
                    {floatingReactions.map(r => (
                        <motion.div
                            key={r.id}
                            initial={{ opacity: 1, y: 0, x: 0, scale: 0.5 }}
                            animate={{
                                opacity: [1, 1, 0],
                                y: -380,
                                x: [0, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 80],
                                scale: [0.5, 1.4, 1.1],
                            }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 2.6, ease: "easeOut" }}
                            style={{ position: 'absolute', bottom: '90px', left: `${r.left}%` }}
                            className="flex flex-col items-center justify-center select-none"
                        >
                            <span className="text-[2.2rem] drop-shadow-lg leading-none">{r.emoji}</span>
                            {r.username && (
                                <span className="text-[10px] bg-black/60 px-2 py-0.5 rounded-full mt-1 font-medium text-white/90 whitespace-nowrap shadow-sm backdrop-blur-sm tracking-wider">
                                    {r.username}
                                </span>
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            <AnimatePresence>
                {isQROpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-300 flex items-center justify-center bg-black/80 backdrop-blur-3xl"
                        onClick={() => setIsQROpen(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            role="dialog"
                            aria-modal="true"
                            aria-label="Share Room"
                            className="text-center p-6 md:p-12 rounded-4xl md:rounded-[3.5rem] border border-white/10 bg-[#09090b]/80 shadow-2xl w-[90%] max-w-sm flex flex-col items-center"
                        >
                            <h2 className="flex items-center justify-center gap-2 text-xl font-bold text-white mb-4">
                                <QrCode size={20} className="text-neutral-400" />
                                Share Room
                            </h2>

                            {/* Room Code Display */}
                            <div className="w-full text-center justify-center flex mb-6">
                                <div className="text-3xl md:text-4xl font-black text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20 rounded-xl px-6 md:px-12 py-3 inline-block tracking-widest shadow-[0_0_30px_rgba(30,215,96,0.15)]">
                                    {roomCode}
                                </div>
                            </div>

                            <div className="relative mb-6 w-full flex justify-center">
                                <div className="text-neutral-400 text-xs font-semibold tracking-widest uppercase text-center mb-4 absolute -top-8 w-full">Or Scan QR</div>
                                <div className="bg-white p-4 rounded-xl shadow-2xl w-max">
                                    <FastQRCode
                                        url={typeof window !== 'undefined' ? window.location.href : `https://beatloom.vercel.app/${roomCode}`}
                                        isVisible={isQROpen}
                                        onGenerated={(url) => setQrDataUrl(url)}
                                    />
                                </div>
                            </div>

                            {/* Copy URL Button */}
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(typeof window !== "undefined" ? window.location.href : `https://beatloom.com/${roomCode}`);
                                    setIsQROpen(false);
                                }}
                                className="w-full flex items-center justify-between px-4 py-3 bg-white/5 hover:bg-white/10 active:bg-white/5 border border-white/10 rounded-2xl transition-all duration-200 group cursor-pointer mb-3 overflow-hidden"
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1 mr-3">
                                    <div className="text-neutral-400 bg-white/10 p-2 rounded-lg shrink-0">
                                        <Link2 size={18} />
                                    </div>
                                    <div className="flex flex-col items-start min-w-0 flex-1 text-left">
                                        <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-bold mb-0.5">Copy Link</span>
                                        <span className="text-xs font-mono text-white/90 truncate w-full max-w-full">
                                            {typeof window !== "undefined" ? window.location.href : `https://beatloom.com/${roomCode}`}
                                        </span>
                                    </div>
                                </div>
                                <div className="text-neutral-500 group-hover:text-white transition-colors p-2.5 bg-white/10 rounded-xl shrink-0">
                                    <Copy size={16} />
                                </div>
                            </button>

                            {/* Copy QR Code Image Button */}
                            <button
                                onClick={handleCopyQR}
                                className="w-full flex items-center justify-between px-4 py-3 bg-white/5 hover:bg-white/10 active:bg-white/5 border border-white/10 rounded-2xl transition-all duration-200 group cursor-pointer mb-3 overflow-hidden"
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1 mr-3">
                                    <div className="text-[#22c55e] bg-[#22c55e]/10 p-2 rounded-lg shrink-0">
                                        <QrCode size={18} />
                                    </div>
                                    <div className="flex flex-col items-start min-w-0 flex-1 text-left">
                                        <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-bold mb-0.5">Copy QR Image</span>
                                        <span className="text-xs font-semibold text-white/90 truncate w-full max-w-full">
                                            BeatLoom QR Code
                                        </span>
                                    </div>
                                </div>
                                <div className="text-neutral-500 group-hover:text-[#22c55e] transition-colors p-2.5 bg-white/10 rounded-xl shrink-0">
                                    <Copy size={16} />
                                </div>
                            </button>

                            <button
                                onClick={() => setIsQROpen(false)}
                                className="w-full py-3 rounded-2xl text-neutral-400 font-semibold text-sm hover:text-white hover:bg-white/5 transition-all"
                            >
                                Close
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>


            <div className={`dashboard-container relative ${isMobileSidebarOpen ? 'z-105' : 'z-10'} flex-1 flex min-h-0`}>
                <motion.aside
                    initial={{ x: -100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className={`sidebar ${isMobileSidebarOpen ? 'mobile-open' : ''}`}
                >
                    <div className="sidebar-logo flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                            <div className="logo-icon-container">
                                <Waves size={24} className="text-black" />
                            </div>
                            <span className="bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">BeatLoom</span>
                        </div>
                        <button className="md:hidden text-white/50 hover:text-white mr-4 p-2" onClick={() => setIsMobileSidebarOpen(false)}>
                            <X size={24} />
                        </button>
                    </div>

                    <nav className="menu-section">
                        <div className="menu-group">
                            <p className="menu-title">Control Center</p>
                            <ul className="menu-list">
                                {[
                                    { title: "Home", icon: Home },
                                    { title: "Search", icon: Search },
                                    { title: "Your Library", icon: Library },
                                    { title: "Live Chat", icon: MessageCircle, hasUnread: true }
                                ].map((item) => (
                                    <motion.li
                                        whileTap={{ scale: 0.96 }}
                                        key={item.title}
                                        className={`menu-item relative ${activeItem === item.title ? "active" : ""}`}
                                        onClick={() => {
                                            setActiveItem(item.title);
                                            setCurrentView(item.title);
                                            setIsMobileSidebarOpen(false);
                                            if (item.title === "Live Chat") setHasUnreadChat(false);
                                        }}
                                    >
                                        <item.icon size={20} />
                                        <span>{item.title}</span>
                                        {item.title === "Live Chat" && hasUnreadChat && activeItem !== "Live Chat" && (
                                            <div className="notification-dot" />
                                        )}
                                    </motion.li>
                                ))}

                            </ul>
                        </div>

                        <div className="menu-group">
                            <p className="menu-title">Room Monitor</p>
                            <ul className="menu-list">
                                <li className="menu-item" onClick={() => { setCurrentView("Members"); setActiveItem("Members"); setIsMobileSidebarOpen(false); }}>
                                    <Users size={18} />
                                    <span>{listeners.length} Joined</span>
                                    {listeners.length > 0 && <span className="ml-auto w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_green] animate-pulse" />}
                                </li>
                                <div className="relative flex flex-col" onMouseLeave={() => setIsShareOpen(false)}>
                                    <li className="menu-item" onClick={() => setIsShareOpen(!isShareOpen)}>
                                        <Link2 size={18} />
                                        <span className="font-mono text-xs opacity-80">{roomCode}</span>
                                        <Copy size={14} className="ml-auto opacity-40 hover:opacity-100 transition-opacity" onClick={(e) => {
                                            e.stopPropagation();
                                            navigator.clipboard.writeText(typeof window !== "undefined" ? window.location.href : roomCode);
                                        }} />
                                    </li>

                                    <AnimatePresence>
                                        {isShareOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, height: 'auto', scale: 1 }}
                                                exit={{ opacity: 0, height: 0, scale: 0.95 }}
                                                transition={{ duration: 0.15, ease: "easeOut" }}
                                                className="w-full z-50 bg-[#111114] border border-white/10 rounded-xl p-1.5 shadow-2xl flex flex-col mb-2 overflow-hidden origin-top"

                                            >
                                                <button
                                                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors text-sm text-left text-white mb-1"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigator.clipboard.writeText(typeof window !== "undefined" ? window.location.href : roomCode);
                                                        setIsShareOpen(false);
                                                    }}
                                                >
                                                    <Link2 size={16} className="opacity-70" />
                                                    <span>Share room link</span>
                                                </button>
                                                <button
                                                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors text-sm text-left text-white"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setIsQROpen(true);
                                                        setIsShareOpen(false);
                                                    }}
                                                >
                                                    <QrCode size={16} className="opacity-70" />
                                                    <span>Show QR-Code</span>
                                                </button>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                <div className="h-1px bg-white/5 my-4 mx-2" />

                                <li className="menu-item group" onClick={() => { handleUploadClick(); setIsMobileSidebarOpen(false); }}>
                                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                                        <Upload size={16} />
                                    </div>
                                    <span>Local Media</span>
                                </li>
                            </ul>
                        </div>

                        <div className="menu-group mt-6 border-t border-white/5 pt-6 px-1">
                            <p className="text-[10px] font-bold tracking-widest text-white/40 uppercase mb-3 flex items-center gap-2">
                                <Play size={12} className="text-white/40" /> PLAYBACK CONTROL
                            </p>
                            <div className={`flex items-center bg-[#282828] rounded-xl p-1 border border-white/5 w-full relative ${!isHost ? 'opacity-90 cursor-default' : ''}`}>
                                {/* Active Slider indicator */}
                                <div
                                    className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg transition-all duration-300 ease-in-out ${roomPermissions.playControl === 'admin'
                                        ? 'bg-[#22c55e] left-[calc(50%+2px)]'
                                        : 'bg-[#3b3b3b] left-1'
                                        }`}
                                />
                                <button
                                    onClick={() => {
                                        if (!isHost) return;
                                        const newPermissions = {
                                            playControl: 'everyone',
                                            pauseControl: 'everyone',
                                            seekControl: 'everyone',
                                            skipControl: 'everyone'
                                        };
                                        updatePermissions(newPermissions);
                                    }}
                                    className={`flex-1 flex items-center justify-center gap-2 py-1.5 rounded-lg text-[12px] font-medium transition-all z-10 ${roomPermissions.playControl === 'everyone' ? 'text-white' : 'text-white/40'
                                        } ${!isHost ? 'cursor-default' : 'hover:text-white/70'}`}
                                >
                                    <Users size={14} className={roomPermissions.playControl === 'everyone' ? 'text-white' : 'text-white/40'} /> Everyone
                                </button>
                                <button
                                    onClick={() => {
                                        if (!isHost) return;
                                        const newPermissions = {
                                            playControl: 'admin',
                                            pauseControl: 'admin',
                                            seekControl: 'admin',
                                            skipControl: 'admin'
                                        };
                                        updatePermissions(newPermissions);
                                    }}
                                    className={`flex-1 flex items-center justify-center gap-2 py-1.5 rounded-lg text-[12px] font-medium transition-all z-10 ${roomPermissions.playControl === 'admin' ? 'text-white' : 'text-white/40'
                                        } ${!isHost ? 'cursor-default' : 'hover:text-[#22c55e]'}`}
                                >
                                    <Crown size={14} className={roomPermissions.playControl === 'admin' ? 'text-white' : 'currentColor'} /> Admins
                                </button>
                            </div>
                            {!isHost && (
                                <p className="text-[10px] text-white/30 mt-2 px-1 italic">
                                    ReadOnly: Only host can change permissions
                                </p>
                            )}
                        </div>
                    </nav>

                    <div className="relative mt-10">
                        <AnimatePresence>
                            {isProfileOpen && (
                                <motion.div
                                    initial={{ opacity: 0, x: -10, scale: 0.95 }}
                                    animate={{ opacity: 1, x: 0, scale: 1 }}
                                    exit={{ opacity: 0, x: -10, scale: 0.95 }}
                                    transition={{ duration: 0.15, ease: "easeOut" }}
                                    className="absolute bottom-0 left-[105%] w-[240px] bg-[#121212] border border-white/5 rounded-[1.2rem] p-1.5 shadow-2xl z-50 flex flex-col"
                                >
                                    <div className="flex items-center gap-3 p-3 mb-1 border-b border-white/5">
                                        {mounted ? (
                                            <img
                                                src={`https://api.dicebear.com/7.x/notionists/svg?seed=${user?.fullName || clientId}`}
                                                alt="User Profile"
                                                className="w-10 h-10 rounded-[10px] bg-white/10 object-cover shrink-0"
                                            />
                                        ) : (
                                            <div className="w-10 h-10 rounded-[10px] bg-white/10 animate-pulse shrink-0" />
                                        )}
                                        <div className="flex flex-col justify-center overflow-hidden">
                                            <span className="text-[14px] font-bold text-white leading-tight truncate">{user?.fullName || "BeatLoom"}</span>
                                            <span className="text-[12px] font-medium text-[#888888] leading-tight mt-1 truncate">{user?.email || "guest@beatloom.com"}</span>
                                        </div>
                                    </div>

                                    <div className="px-1 py-1 space-y-0.5">
                                        <Link href="/account?tab=billing" className="flex items-center gap-3 w-full px-2 py-2.5 text-[13px] font-semibold text-white bg-gradient-to-r from-[#22c55e]/20 to-transparent hover:from-[#22c55e]/30 rounded-lg transition-all text-left group">
                                            <Sparkles size={16} className="text-[#22c55e] group-hover:scale-110 transition-transform" />
                                            Upgrade to Pro
                                        </Link>

                                        <Link href="/account" className="flex items-center gap-3 w-full px-2 py-2.5 text-[13px] font-medium text-[#a1a1aa] hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left">
                                            <BadgeCheck size={16} className="text-[#a1a1aa]" />
                                            Account
                                        </Link>
                                        <Link href="/account?tab=billing" className="flex items-center gap-3 w-full px-2 py-2.5 text-[13px] font-medium text-[#a1a1aa] hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left">
                                            <CreditCard size={16} className="text-[#a1a1aa]" />
                                            Billing
                                        </Link>
                                        <Link href="/account?tab=notifications" className="flex items-center gap-3 w-full px-2 py-2.5 text-[13px] font-medium text-[#a1a1aa] hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left">
                                            <Bell size={16} className="text-[#a1a1aa]" />
                                            Notifications
                                        </Link>
                                    </div>

                                    <div className="mt-2 pt-1 border-t border-white/5 px-1 pb-1">
                                        <button
                                            onClick={async () => {
                                                try {
                                                    const { getApiUrl } = await import("../../../lib/config.js");
                                                    const apiUrl = getApiUrl();
                                                    await fetch(`${apiUrl}/api/auth/logout`, {
                                                        method: "POST",
                                                        credentials: "include"
                                                    });
                                                } catch (e) {
                                                    console.error("Logout error:", e);
                                                } finally {
                                                    localStorage.removeItem("token");
                                                    window.location.href = "/login";
                                                }
                                            }}
                                            className="flex items-center gap-3 w-full px-2 py-2 text-[13px] font-medium text-[#a1a1aa] hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left group"
                                        >
                                            <LogOut size={16} className="text-[#a1a1aa] group-hover:text-white" />
                                            Log out
                                        </button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <motion.div
                            onClick={() => setIsProfileOpen(!isProfileOpen)}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            className="user-profile hover:bg-white/5 transition-colors flex items-center gap-3 p-3 rounded-xl border border-white/5 cursor-pointer relative"
                        >
                            {mounted ? (
                                <img
                                    src={`https://api.dicebear.com/7.x/notionists/svg?seed=${user?.fullName || clientId}`}
                                    alt="User Profile"
                                    className="w-9 h-9 rounded-md bg-white/10 object-cover border border-white/10 shrink-0"
                                />
                            ) : (
                                <div className="w-9 h-9 rounded-md bg-white/10 animate-pulse shrink-0" />
                            )}
                            <div className="user-info flex flex-col justify-center flex-1 overflow-hidden">
                                <span className="user-name truncate text-[13px] font-semibold text-white leading-tight">{user?.fullName || "BeatLoom"}</span>
                                <span className="user-email truncate text-[11px] text-white/50 leading-tight mt-0.5">{user?.email || "guest@beatloom.com"}</span>
                            </div>
                            <ChevronsUpDown size={14} className="ml-auto text-white/40 shrink-0" />
                        </motion.div>
                    </div>
                </motion.aside>

                <main className="main-area">
                    <header className="header">
                        <div className="header-controls">
                            <button className="btn-icon md:hidden mr-2" onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}>
                                {isMobileSidebarOpen ? <X size={24} /> : <Menu size={24} />}
                            </button>
                            <button className="btn-icon hide-on-mobile md:flex" onClick={() => { setCurrentView("Home"); setActiveItem("Home"); }}>
                                <ChevronLeft size={24} />
                            </button>
                            <button className="btn-icon hide-on-mobile md:flex">
                                <ChevronRight size={24} />
                            </button>
                        </div>

                        {currentView === "Search" ? (
                            <div className="search-bar" data-tutorial="youtube-input">
                                <Youtube size={18} className="text-green-500 shrink-0" />
                                <input
                                    type="text"
                                    placeholder="Search YouTube or paste link..."
                                    value={ytInput}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setYtInput(val);
                                        // Auto-add if it's a complete valid URL directly pasted
                                        const isUrl = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^"&?\/\s]{11})/.test(val);
                                        if (isUrl && !uploading) {
                                            handleYouTubeAdd(val);
                                        }
                                    }}
                                    onKeyDown={(e) => e.key === "Enter" && handleYouTubeSearch()}
                                    className="font-medium bg-transparent border-none text-white w-full outline-none"
                                />
                                {ytInput && !uploading ? (
                                    <button className="focus:outline-none shrink-0" onClick={handleYouTubeSearch}>
                                        <Search size={16} className="text-[#22c55e] hover:text-white transition-colors" />
                                    </button>
                                ) : uploading ? (
                                    <PremiumLoader size="small" />
                                ) : null}
                            </div>
                        ) : (
                            <div className="flex-1"></div>
                        )}

                        <div className="hidden md:flex gap-4 items-center">
                            {/* Floating Emoji Reaction Trigger */}
                            <div className="relative">
                                <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => setShowReactionPanel(p => !p)}
                                    className="btn-icon text-[18px]"
                                    title="Send a reaction"
                                >
                                    <Smile size={20} />
                                </motion.button>
                                <AnimatePresence>
                                    {showReactionPanel && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8, scale: 0.92 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.92 }}
                                            transition={{ duration: 0.15 }}
                                            className="absolute right-0 top-full mt-2 bg-[#111114] border border-white/10 rounded-2xl p-2 shadow-2xl z-50 flex gap-1"
                                        >
                                            {emojis.map(emoji => (
                                                <motion.button
                                                    key={emoji}
                                                    whileHover={{ scale: 1.3 }}
                                                    whileTap={{ scale: 0.9 }}
                                                    onClick={() => launchReaction(emoji)}
                                                    className="w-9 h-9 flex items-center justify-center text-[20px] hover:bg-white/10 rounded-xl transition-colors"
                                                >
                                                    {emoji}
                                                </motion.button>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                            <motion.button whileHover={{ scale: 1.1 }} className="btn-icon">
                                <Bell size={20} />
                            </motion.button>
                            <motion.button whileHover={{ scale: 1.1 }} className="btn-icon">
                                <Smartphone size={20} />
                            </motion.button>
                        </div>
                    </header>

                    <div className="content_area flex flex-col">
                        <AnimatePresence mode="wait">
                            {(currentView === "Home" || currentView === "Members") && (
                                <motion.div
                                    key="home"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="flex gap-4 min-h-0 h-full"
                                >
                                    {/* Left: Home Content — shrinks when Members panel opens */}
                                    <div className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
                                        {/* Public Playlists Section */}
                                        <div className="mb-10 mt-4">
                                            <h1 className="text-4xl font-black tracking-tight mb-8">Welcome back</h1>

                                            <div className="relative w-full overflow-hidden">
                                                <div className="flex overflow-x-auto pb-6 -mx-4 px-4 snap-x snap-mandatory hide-scrollbar gap-6">
                                                    {isLoadingPublicPlaylists ? (
                                                        <div className="flex gap-6">
                                                            {[1, 2, 3, 4, 5].map(i => (
                                                                <div key={i} className="w-[180px] h-[240px] shrink-0 bg-white/5 rounded-[2.5rem] animate-pulse" />
                                                            ))}
                                                        </div>
                                                    ) : publicPlaylists && publicPlaylists.length > 0 ? (
                                                        publicPlaylists.map((playlist, idx) => (
                                                            <div
                                                                key={playlist._id}
                                                                onClick={() => setSelectedPlaylist && setSelectedPlaylist(playlist)}
                                                                className="group relative shrink-0 w-[180px] flex flex-col items-start justify-end p-6 rounded-[2.5rem] bg-white/5 border border-white/5 aspect-[3/4] active:scale-95 transition-all overflow-hidden snap-start cursor-pointer hover:bg-white/10 hover:border-white/10"
                                                            >
                                                                {playlist.thumbnail ? (
                                                                    <img
                                                                        src={playlist.thumbnail}
                                                                        alt={playlist.name}
                                                                        className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-70 group-hover:scale-105 transition-all duration-700"
                                                                    />
                                                                ) : (
                                                                    <div className="absolute inset-0 bg-gradient-to-br from-[#22c55e]/20 to-black/80 group-hover:scale-105 transition-all duration-700" />
                                                                )}
                                                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                                                                <div className="relative z-10 w-full transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                                                                    <div className="bg-[#22c55e] text-black w-12 h-12 rounded-full flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(30,215,96,0.3)] opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 transition-all duration-300">
                                                                        <Play fill="black" size={20} className="ml-1" />
                                                                    </div>
                                                                    <h3 className="font-bold text-white text-lg leading-tight drop-shadow-md line-clamp-2 mb-1 group-hover:text-[#22c55e] transition-colors">{playlist.name}</h3>
                                                                    <p className="text-[11px] text-white/50 font-bold uppercase tracking-[0.1em]">{playlist.tracks?.length || 0} Tracks</p>
                                                                </div>
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <div className="w-full p-12 rounded-[3rem] bg-white/5 border border-white/5 text-center flex flex-col items-center">
                                                            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                                                                <ListMusic size={32} className="text-white/20" />
                                                            </div>
                                                            <p className="text-sm font-bold text-white/40 tracking-wide">No public playlists found in the library</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                                            <h2 className="section-title mb-0">Synchronized Queue</h2>
                                            <div className="flex gap-3">
                                                <button className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-black font-bold text-sm shadow-lg hover:scale-105 transition-transform" onClick={() => playQueue(0)}>
                                                    <Play size={16} fill="black" /> Play Host
                                                </button>
                                            </div>
                                        </div>

                                        {/* Add Queue to Playlist Button */}
                                        {audioSources.length > 0 && (
                                            <div className="mb-6">
                                                <button 
                                                    onClick={handleShowAddQueueModal}
                                                    className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-[#22c55e]/10 border border-[#22c55e]/30 text-[#22c55e] font-bold text-sm hover:bg-[#22c55e]/20 transition-all"
                                                >
                                                    <Plus size={18} />
                                                    SAVE ROOM QUEUE TO PLAYLIST
                                                </button>
                                            </div>
                                        )}

                                        {uploadFeedback && (
                                            <div className="mb-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">
                                                {uploadFeedback}
                                            </div>
                                        )}

                                        <div className="track-list">
                                            <div className="hidden md:grid grid-cols-[48px_1fr_200px_100px] items-center px-4 mb-4 text-[11px] font-bold uppercase tracking-widest text-white/20">
                                                <span>#</span>
                                                <span>Collection</span>
                                                <span>Origin</span>
                                                <span>State</span>
                                            </div>

                                            {audioSources.map((track, index) => (
                                                <motion.div
                                                    key={track.url + index}
                                                    initial={{ opacity: 0, x: -10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    transition={{ delay: index * 0.05 }}
                                                    className="track-item group"
                                                    onClick={() => playQueue(index)}
                                                >
                                                    <span className="track-index">
                                                        {playbackState.audioSource === track.url && isPlaying ? (
                                                            <motion.div
                                                                animate={{ scaleY: [1, 1.5, 0.8, 1.2, 1] }}
                                                                transition={{ repeat: Infinity, duration: 0.8 }}
                                                                className="w-1 h-3 bg-[#22c55e]"
                                                            />
                                                        ) : (
                                                            index + 1
                                                        )}
                                                    </span>
                                                    <div className="flex items-center gap-4">
                                                        <div className="track-image-small overflow-hidden ring-1 ring-white/10 group-hover:ring-[#22c55e]/30 transition-all">
                                                            {track.type === "youtube" ? <Youtube className="text-green-500" size={20} /> : <Music className="text-white/40" size={20} />}
                                                        </div>
                                                        <div>
                                                            <p className="track-name group-hover:text-[#22c55e] transition-colors">
                                                                {track.title || "Encoded stream " + (index + 1)}
                                                            </p>
                                                            <p className="track-artist">Live Protocol v2</p>
                                                        </div>
                                                    </div>
                                                    <span className="track-album flex items-center gap-2 text-white/40">
                                                        {track.type === "youtube" ? "Cloud Sync" : "Local Link"}
                                                        <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                                    </span>
                                                    <span className={`text-xs font-bold ${playbackState.audioSource === track.url ? "text-[#22c55e] shadow-[0_0_10px_rgba(30,215,96,0.3)]" : "text-white/20"}`}>
                                                        {playbackState.audioSource === track.url ? "BROADCASTING" : "STANDBY"}
                                                    </span>
                                                </motion.div>
                                            ))}

                                            {audioSources.length === 0 && (
                                                <div className="flex flex-col items-center justify-center py-16 text-center">
                                                    <div className="text-4xl mb-4">🎵</div>
                                                    <h3 className="text-white/60 font-semibold text-lg mb-1">Queue is empty</h3>
                                                    <p className="text-white/30 text-sm">Upload music or search YouTube to get started</p>
                                                </div>
                                            )}
                                        </div>{/* end track-list */}
                                    </div>{/* end left panel */}

                                    {/* Right: Members Panel — fixed drawer on mobile, inline sidebar on desktop */}
                                    {/* Mobile backdrop */}
                                    {currentView === "Members" && (
                                        <div
                                            className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-[299]"
                                            onClick={() => { setCurrentView("Home"); setActiveItem("Home"); }}
                                        />
                                    )}
                                    <AnimatePresence>
                                        {currentView === "Members" && (
                                            <motion.div
                                                key="members-panel"
                                                initial={{ opacity: 0, x: 40 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 40 }}
                                                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                                className="fixed top-0 right-0 bottom-0 z-[300] w-[85vw] max-w-sm md:static md:inset-auto md:z-auto md:w-[260px] shrink-0 flex flex-col bg-[#0d0d0f] border-l border-white/5 md:border md:border-white/5 md:rounded-2xl overflow-hidden shadow-2xl"
                                            >
                                                {/* Panel Header */}
                                                <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0d0d0f] shrink-0">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-7 h-7 rounded-lg bg-[#22c55e]/10 flex items-center justify-center">
                                                            <Users size={14} className="text-[#22c55e]" />
                                                        </div>
                                                        <span className="text-sm font-bold text-white">Connected</span>
                                                        <span className="text-[11px] font-semibold text-white/40 bg-white/5 px-2 py-0.5 rounded-full">{listeners.length}</span>
                                                    </div>
                                                    <button
                                                        onClick={() => { setCurrentView("Home"); setActiveItem("Home"); }}
                                                        className="w-8 h-8 md:w-6 md:h-6 rounded-lg hover:bg-white/10 text-white/30 hover:text-white transition-colors flex items-center justify-center"
                                                    >
                                                        <X size={15} />
                                                    </button>
                                                </div>
                                                {/* User List */}
                                                <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                                                    {listeners.map((u) => (
                                                        <div key={u.clientId} className="flex items-center gap-2.5 px-2.5 py-3 md:py-2 rounded-xl hover:bg-white/5 transition-colors group">
                                                            <div className="relative shrink-0">
                                                                <img
                                                                    src={`https://api.dicebear.com/7.x/notionists/svg?seed=${u.username || u.clientId}`}
                                                                    alt={u.username}
                                                                    className="w-10 h-10 md:w-8 md:h-8 rounded-lg bg-white/10 object-cover border border-white/5"
                                                                />
                                                                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 md:w-2 md:h-2 bg-[#22c55e] rounded-full border-[1.5px] border-[#0d0d0f]"></span>
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center gap-1">
                                                                    <span className="text-[13px] md:text-[12px] font-semibold text-white truncate">{u.username || "Guest"}</span>
                                                                    {u.isAdmin && <Crown size={11} className="text-[#f59e0b] shrink-0" />}
                                                                </div>
                                                                <div className="flex items-center gap-1.5">
                                                                    <span className={`text-[11px] md:text-[10px] font-semibold ${u.isAdmin ? 'text-[#f59e0b]' : 'text-white/30'}`}>{u.isAdmin ? "Host" : "Listener"}</span>
                                                                    {u.clientId === clientId && <span className="text-[10px] md:text-[9px] text-white/20 font-medium">• you</span>}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </motion.div>
                            )}


                            {currentView === "Live Chat" && (
                                <motion.div
                                    key="chat"
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="chat-wrapper flex flex-col flex-1 min-h-0 overflow-hidden"
                                >
                                    {/* Chat Area Only - No Members Sidebar */}
                                    <div className="flex-1 flex flex-col bg-[#0c0c0e] relative overflow-hidden">
                                        {/* Chat Header */}
                                        <div className="p-4 border-b border-white/5 bg-[#0d0d0f] flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#22c55e]/20 to-[#22c55e]/5 flex items-center justify-center border border-[#22c55e]/20">
                                                    <MessageCircle size={20} className="text-[#22c55e]" />
                                                </div>
                                                <div>
                                                    <h3 className="text-sm font-bold text-white">Live Chat</h3>
                                                    <p className="text-[11px] text-white/40">Room: {roomCode}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse shadow-[0_0_10px_#22c55e]"></span>
                                                <span className="text-[11px] text-[#22c55e] font-medium">Live</span>
                                            </div>
                                        </div>

                                        {/* Messages Area */}
                                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                            {messages.length === 0 && (
                                                <motion.div
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    className="h-full flex flex-col items-center justify-center opacity-40"
                                                >
                                                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                                                        <MessageCircle size={32} className="text-[#22c55e]" />
                                                    </div>
                                                    <p className="text-sm font-semibold text-white">No messages yet</p>
                                                    <p className="text-xs text-white/50 mt-1">Start the conversation!</p>
                                                </motion.div>
                                            )}
                                            {messages.map((msg, idx) => {
                                                const isOwnMessage = msg.clientId === clientId;
                                                return (
                                                    <motion.div
                                                        initial={{ opacity: 0, y: 10 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        key={msg.id}
                                                        className={`flex items-end gap-3 ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}
                                                    >
                                                        {/* Avatar - only show for others */}
                                                        {!isOwnMessage && (
                                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-white/30 to-white/10 flex items-center justify-center text-white text-xs font-bold shrink-0">
                                                                {msg.username[0].toUpperCase()}
                                                            </div>
                                                        )}

                                                        <div className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'} max-w-[75%] relative group`}>

                                                            {/* Username and time */}
                                                            <div className="flex items-center gap-2 mb-1 px-1">
                                                                <span className={`text-[11px] font-medium ${msg.isAdmin ? 'text-[#22c55e]' : 'text-white/50'}`}>
                                                                    {isOwnMessage ? 'You' : msg.username}
                                                                </span>
                                                                {msg.isAdmin && <Crown size={10} className="text-[#22c55e]" />}
                                                                <span className="text-[9px] text-white/30">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                            </div>

                                                            {/* Message Bubble */}
                                                            <div className={`px-4 py-2.5 text-[14px] leading-relaxed ${isOwnMessage ? 'bg-white text-black rounded-2xl rounded-br-sm' : 'bg-[#2a2a2e] text-white rounded-2xl rounded-bl-sm border border-white/10'}`}>
                                                                {msg.message}
                                                            </div>


                                                        </div>
                                                    </motion.div>
                                                );
                                            })}
                                            <div ref={chatEndRef} />
                                        </div>

                                        {/* Input Area */}
                                        <div className="p-4 bg-[#0d0d0f] border-t border-white/5">
                                            <form
                                                onSubmit={(e) => {
                                                    e.preventDefault();
                                                    if (chatInput.trim()) {
                                                        sendMessage(chatInput);
                                                        setChatInput("");
                                                    }
                                                }}
                                                className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 py-2 focus-within:border-[#22c55e]/50 focus-within:bg-white/[0.08] transition-all"
                                            >
                                                {/* Emoji Button */}
                                                <div className="relative">
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                                        className="h-8 w-8 rounded-full flex items-center justify-center text-white/50 hover:text-[#22c55e] hover:bg-white/10 transition-all"
                                                    >
                                                        <Smile size={18} />
                                                    </button>

                                                    {/* Emoji Picker Popup */}
                                                    <AnimatePresence>
                                                        {showEmojiPicker && (
                                                            <motion.div
                                                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                                className="absolute bottom-full left-0 mb-2 bg-[#1a1a1e] border border-white/10 rounded-xl p-3 shadow-2xl z-50"
                                                            >
                                                                <div className="grid grid-cols-8 gap-1">
                                                                    {emojis.map((emoji) => (
                                                                        <button
                                                                            key={emoji}
                                                                            type="button"
                                                                            onClick={() => insertEmoji(emoji)}
                                                                            className="w-8 h-8 flex items-center justify-center text-[18px] hover:bg-white/10 rounded-lg transition-colors"
                                                                        >
                                                                            {emoji}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                                <div className="mt-2 pt-2 border-t border-white/10 flex gap-1">
                                                                    {["🎵", "🎶", "🎤", "🎧", "🎸", "🥁"].map((emoji) => (
                                                                        <button
                                                                            key={emoji}
                                                                            type="button"
                                                                            onClick={() => insertEmoji(emoji)}
                                                                            className="w-7 h-7 flex items-center justify-center text-[16px] hover:bg-white/10 rounded-lg transition-colors"
                                                                        >
                                                                            {emoji}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>

                                                <input
                                                    type="text"
                                                    placeholder="Type a message..."
                                                    value={chatInput}
                                                    onChange={(e) => setChatInput(e.target.value)}
                                                    onFocus={() => setShowEmojiPicker(false)}
                                                    className="flex-1 bg-transparent border-none text-white text-sm outline-none placeholder:text-white/30"
                                                />
                                                <motion.button
                                                    type="submit"
                                                    disabled={!chatInput.trim()}
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    className="h-9 w-9 rounded-full bg-[#22c55e] disabled:bg-white/10 disabled:opacity-50 flex items-center justify-center text-black transition-all shadow-[0_0_20px_rgba(30,215,96,0.2)] hover:shadow-[0_0_30px_rgba(30,215,96,0.4)]"
                                                >
                                                    <Send size={18} />
                                                </motion.button>
                                            </form>
                                        </div>
                                    </div>
                                </motion.div>
                            )}



                            {currentView === "Search" && (
                                <motion.div
                                    key="search"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                >
                                    <h2 className="section-title mb-6">Search Results</h2>
                                    {isSearching ? (
                                        <div className="flex justify-center p-10">
                                            <PremiumLoader size="medium" />
                                        </div>
                                    ) : searchResults.length > 0 ? (
                                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 pb-24">
                                            {searchResults.map((video, idx) => (
                                                <div
                                                    key={idx}
                                                    className="group relative flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-[#22c55e]/30 hover:bg-white/10 transition-all overflow-hidden"
                                                >
                                                    {/* Green glow on hover overlay */}
                                                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-[inset_0_0_20px_rgba(30,215,96,0.05)] rounded-2xl"></div>

                                                    {/* Click area for adding to room */}
                                                    <div 
                                                        className="flex-1 flex items-center gap-4 cursor-pointer"
                                                        onClick={() => handleYouTubeAdd(video.url, video.title, video.durationSeconds, video.duration)}
                                                    >
                                                        {/* Index Column */}
                                                        <div className="w-6 shrink-0 text-center text-white/30 group-hover:text-[#22c55e] font-semibold text-sm transition-colors relative flex items-center justify-center">
                                                            <span>#{idx + 1}</span>
                                                        </div>

                                                        {/* Thumbnail Column */}
                                                        <div className="relative shrink-0">
                                                            <img src={video.thumbnail} alt={video.title} className="w-20 h-20 object-cover rounded-xl shadow-md border border-white/10 group-hover:shadow-[0_0_15px_rgba(30,215,96,0.2)] transition-shadow" />
                                                            {/* Play badge overlay */}
                                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl backdrop-blur-[1px]">
                                                                <svg width="24" height="24" viewBox="0 0 24 24" fill="white" className="drop-shadow-lg"><path d="M8 5v14l11-7z" /></svg>
                                                            </div>
                                                        </div>

                                                        {/* Content Column */}
                                                        <div className="flex flex-col flex-1 min-w-0 pr-2">
                                                            <h3 className="text-sm md:text-base font-bold text-white/90 group-hover:text-white truncate leading-tight mb-2">{video.title}</h3>

                                                            <div className="flex items-center gap-3 text-xs text-white/70 font-semibold mt-1">
                                                                <div className="flex items-center gap-1.5 flex-1 min-w-0 group-hover:text-white transition-colors">
                                                                    <svg className="w-3.5 h-3.5 shrink-0 opacity-80 text-[#22c55e]" viewBox="0 0 24 24" fill="currentColor">
                                                                        <path d="M21.582,6.186c-0.23-1.12-1.124-2.015-2.245-2.245C17.359,3.5,12,3.5,12,3.5s-5.359,0-7.337,0.441 c-1.12,0.23-2.015,1.124-2.245,2.245C2,8.165,2,12,2,12s0,3.835,0.418,5.814c0.23,1.12,1.124,2.015,2.245,2.245 C6.641,20.5,12,20.5,12,20.5s5.359,0,7.337-0.441c1.12-0.23,2.015-1.124,2.245-2.245C22,15.835,22,12,22,12 S22,8.165,21.582,6.186z M9.996,15.005l0-6.01l5.518,3.005L9.996,15.005z" />
                                                                    </svg>
                                                                    <span className="truncate tracking-wide">{video.author}</span>
                                                                </div>
                                                                <div className="flex items-center gap-1.5 shrink-0 bg-white/10 px-2 py-0.5 rounded-sm shadow-sm group-hover:bg-white/20 transition-colors text-white/90">
                                                                    <svg className="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                                                                    <span className="tracking-widest">{video.duration || "Live"}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Add to Playlist Button */}
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openAddToPlaylistModal({
                                                                title: video.title,
                                                                url: video.url,
                                                                type: 'youtube-proxy',
                                                                durationSeconds: video.durationSeconds,
                                                                videoId: video.videoId,
                                                                thumbnail: video.thumbnail
                                                            });
                                                        }}
                                                        className="p-2 rounded-xl bg-white/5 hover:bg-[#22c55e]/20 text-white/50 hover:text-[#22c55e] transition-all shrink-0"
                                                        title="Add to Playlist"
                                                    >
                                                        <ListMusic size={18} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-20 text-white/50">Search for tracks or paste a YouTube link above.</div>
                                    )}
                                </motion.div>
                            )}

                            {currentView === "Your Library" && (
                                <motion.div
                                    key="library"
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="h-full pb-20"
                                >
                                    {viewingPlaylist ? (
                                        <div className="h-full">
                                            <button 
                                                onClick={() => setViewingPlaylist(null)}
                                                className="flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-6 group"
                                            >
                                                <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                                                <span className="font-bold text-sm uppercase tracking-widest">Back to Library</span>
                                            </button>

                                            <div className="flex flex-col md:flex-row items-end gap-8 mb-12">
                                                <div className="w-48 h-48 md:w-64 md:h-64 rounded-[2.5rem] bg-gradient-to-br from-white/10 to-white/5 flex items-center justify-center shadow-2xl relative overflow-hidden group/thumb">
                                                    {viewingPlaylist.thumbnail ? (
                                                        <img src={viewingPlaylist.thumbnail} className="w-full h-full object-cover transition-transform duration-700 group-hover/thumb:scale-110" alt="" />
                                                    ) : (
                                                        <ListMusic size={64} className="text-white/10" />
                                                    )}
                                                    <div className="absolute inset-0 bg-black/20 group-hover/thumb:bg-black/0 transition-colors" />
                                                </div>

                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <span className="px-3 py-1 rounded-full bg-[#22c55e]/10 text-[#22c55e] text-[10px] font-black uppercase tracking-wider border border-[#22c55e]/20">Playlist</span>
                                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${viewingPlaylist.isPublic ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-white/5 text-white/40 border-white/10'}`}>
                                                            {viewingPlaylist.isPublic ? 'Public' : 'Private'}
                                                        </span>
                                                    </div>
                                                    <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter mb-4">{viewingPlaylist.name}</h1>
                                                    <div className="flex items-center gap-4 text-white/60 font-bold text-sm">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
                                                                <Music size={12} />
                                                            </div>
                                                            {viewingPlaylist.tracks?.length || 0} tracks
                                                        </div>
                                                        <span className="w-1 h-1 rounded-full bg-white/20" />
                                                        <p className="opacity-60">{viewingPlaylist.description || "No description provided"}</p>
                                                    </div>

                                                    <div className="flex items-center gap-4 mt-8">
                                                        <motion.button 
                                                            whileHover={{ scale: 1.05 }}
                                                            whileTap={{ scale: 0.95 }}
                                                            onClick={() => handlePlayPublicPlaylist(viewingPlaylist._id)}
                                                            className="flex items-center gap-3 px-8 py-4 rounded-full bg-[#22c55e] text-black font-black text-sm shadow-[0_0_30px_rgba(30,215,96,0.3)]"
                                                        >
                                                            <Play fill="black" size={20} />
                                                            Add to Room
                                                        </motion.button>

                                                        {/* Edit Playlist Button */}
                                                        <motion.button 
                                                            whileHover={{ scale: 1.1 }}
                                                            whileTap={{ scale: 0.9 }}
                                                            onClick={openEditPlaylistModal}
                                                            className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-[#22c55e] hover:border-[#22c55e]/30 transition-all"
                                                            title="Edit Playlist"
                                                        >
                                                            <Settings2 size={20} />
                                                        </motion.button>
                                                        
                                                        <motion.button 
                                                            whileHover={{ scale: 1.1 }}
                                                            whileTap={{ scale: 0.9 }}
                                                            onClick={() => handleTogglePlaylistPublic(viewingPlaylist._id, !viewingPlaylist.isPublic)}
                                                            className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white transition-all"
                                                            title={viewingPlaylist.isPublic ? "Make Private" : "Make Public"}
                                                        >
                                                            {viewingPlaylist.isPublic ? <Globe size={20} /> : <Lock size={20} />}
                                                        </motion.button>

                                                        <motion.button 
                                                            whileHover={{ scale: 1.1 }}
                                                            whileTap={{ scale: 0.9 }}
                                                            onClick={() => handleDeletePlaylist(viewingPlaylist._id)}
                                                            className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-green-500/60 hover:text-green-500 transition-all"
                                                            title="Delete Playlist"
                                                        >
                                                            <X size={20} />
                                                        </motion.button>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-2 pb-32">
                                                <div className="grid grid-cols-[48px_1fr_100px] gap-4 px-6 py-3 border-b border-white/5 text-[11px] font-black uppercase tracking-widest text-white/20">
                                                    <span>#</span>
                                                    <span>Title</span>
                                                    <span className="text-right">Action</span>
                                                </div>
                                                
                                                {viewingPlaylist.tracks?.map((pt, idx) => (
                                                    <div key={pt._id || idx} className="grid grid-cols-[48px_1fr_100px] gap-4 items-center px-6 py-4 rounded-2xl hover:bg-white/5 group transition-all">
                                                        <span className="text-sm font-bold text-white/20 group-hover:text-[#22c55e]/60">{idx + 1}</span>
                                                        <div className="flex items-center gap-4 min-w-0">
                                                            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                                                                {pt.trackId?.type === "youtube" ? <Youtube size={16} className="text-green-500" /> : <Music size={16} className="text-white/40" />}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-bold text-white truncate">{pt.trackId?.title || "Unknown Track"}</p>
                                                                <p className="text-[11px] font-bold text-white/20 uppercase tracking-wider">{pt.trackId?.type || "Upload"}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-end">
                                                            <button 
                                                                onClick={() => {
                                                                    if (pt.trackId?._id) {
                                                                        handleDeleteTrackFromPlaylist(viewingPlaylist._id, pt.trackId._id);
                                                                    }
                                                                }}
                                                                disabled={!pt.trackId?._id}
                                                                className="w-8 h-8 rounded-lg flex items-center justify-center text-white/20 hover:text-green-500 hover:bg-green-500/10 transition-all disabled:opacity-0 disabled:pointer-events-none"
                                                            >
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}

                                                {(!viewingPlaylist.tracks || viewingPlaylist.tracks.length === 0) && (
                                                    <div className="py-20 text-center">
                                                        <p className="text-white/20 font-bold tracking-widest uppercase text-xs">This playlist is empty</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="h-full">
                                            <div className="mb-10">
                                                <h2 className="text-3xl font-black text-white mb-2">Your Playlists</h2>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
                                                    {/* Create Playlist Card */}
                                                    <div
                                                        onClick={() => {
                                                            setCreatePlaylistType("create");
                                                            setNewPlaylistName("");
                                                            setIsCreateModalOpen(true);
                                                        }}
                                                        className="group relative flex flex-col items-center justify-center p-8 rounded-[2.5rem] bg-gradient-to-br from-[#22c55e]/10 to-transparent border border-white/10 hover:border-[#22c55e]/40 hover:from-[#22c55e]/20 transition-all cursor-pointer aspect-video overflow-hidden"
                                                    >
                                                        <div className="w-16 h-16 rounded-full bg-[#22c55e]/20 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-[#22c55e]/30 transition-all duration-500 shadow-[0_0_20px_rgba(30,215,96,0.2)] group-hover:shadow-[0_0_30px_rgba(30,215,96,0.4)]">
                                                            <Plus size={32} className="text-[#22c55e]" />
                                                        </div>
                                                        <h3 className="text-sm font-black uppercase tracking-widest text-white group-hover:text-[#22c55e] transition-colors">Create Playlist</h3>
                                                    </div>

                                                    {/* Import Playlist Card */}
                                                    <div
                                                        onClick={handlePlaylistClick}
                                                        className="group relative flex flex-col items-center justify-center p-8 rounded-[2.5rem] bg-gradient-to-br from-[#3b82f6]/10 to-transparent border border-white/10 hover:border-[#3b82f6]/40 hover:from-[#3b82f6]/20 transition-all cursor-pointer aspect-video overflow-hidden"
                                                    >
                                                        <div className="w-16 h-16 rounded-full bg-[#3b82f6]/20 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-[#3b82f6]/30 transition-all duration-500 shadow-[0_0_20px_rgba(59,130,246,0.2)] group-hover:shadow-[0_0_30px_rgba(59,130,246,0.4)]">
                                                            <FolderUp size={32} className="text-[#3b82f6]" />
                                                        </div>
                                                        <h3 className="text-sm font-black uppercase tracking-widest text-white group-hover:text-[#3b82f6] transition-colors">Import Playlist</h3>
                                                    </div>

                                                    {/* Dynamic Playlists */}
                                                    {playlists.map((playlist) => (
                                                        <div
                                                            key={playlist._id}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setViewingPlaylist(playlist);
                                                            }}
                                                            className="group relative flex flex-col items-start justify-end p-8 rounded-[2.5rem] bg-white/5 border border-white/5 hover:border-[#22c55e]/30 hover:bg-white/[0.08] transition-all cursor-pointer aspect-video overflow-hidden"
                                                        >
                                                            {/* Top-right action buttons */}
                                                            <div className="absolute top-6 right-6 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-[15]">
                                                                <button 
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleTogglePlaylistPublic(playlist._id, !playlist.isPublic);
                                                                    }}
                                                                    className="w-10 h-10 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-white/60 hover:text-white hover:bg-black/80 transition-all backdrop-blur-sm"
                                                                    title={playlist.isPublic ? "Make Private" : "Make Public"}
                                                                >
                                                                    {playlist.isPublic ? <Globe size={18} /> : <Lock size={18} />}
                                                                </button>
                                                                <button 
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDeletePlaylist(playlist._id);
                                                                    }}
                                                                    className="w-10 h-10 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center text-green-400 hover:text-green-300 hover:bg-green-500/30 transition-all backdrop-blur-sm"
                                                                    title="Delete Playlist"
                                                                >
                                                                    <X size={18} />
                                                                </button>
                                                            </div>
                                                            {playlist.thumbnail ? (
                                                                <img src={playlist.thumbnail} className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:opacity-40 group-hover:scale-110 transition-all duration-700" alt="" />
                                                            ) : (
                                                                <div className="absolute top-8 right-8 text-white/5 group-hover:text-[#22c55e]/10 transition-colors">
                                                                    <ListMusic size={80} />
                                                                </div>
                                                            )}
                                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                                            
                                                            <div className="relative z-10 w-full">
                                                                <div className="flex items-center gap-2 mb-2">
                                                                    <span className={`w-2 h-2 rounded-full ${playlist.isPublic ? 'bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.5)]' : 'bg-white/20'}`} />
                                                                    <span className="text-[10px] font-black uppercase tracking-widest text-white/40 group-hover:text-white/60">{playlist.isPublic ? 'Public' : 'Private'}</span>
                                                                </div>
                                                                <h3 className="text-2xl font-black text-white truncate max-w-full drop-shadow-lg">{playlist.name}</h3>
                                                                <p className="text-xs text-white/40 font-bold mt-1 uppercase tracking-widest group-hover:text-[#22c55e] transition-colors">{playlist.tracks?.length || 0} tracks</p>
                                                            </div>

                                                            {/* Hover Play Button */}
                                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all duration-500 scale-75 group-hover:scale-100">
                                                                <div className="w-16 h-16 rounded-full bg-[#22c55e] flex items-center justify-center shadow-[0_0_40px_rgba(30,215,96,0.4)]">
                                                                    <Play fill="black" size={24} className="ml-1" />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </main>

            </div>

            {/* NEW: Slim Spotify-like player bar */}
            <motion.footer
                initial={{ y: 100 }}
                animate={{ y: 0 }}
                className="flex-shrink-0 border-t border-white/10 bg-[#0a0a0c]/95 backdrop-blur-lg p-3 md:p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] shadow-[0_-5px_15px_rgba(0,0,0,0.3)] z-50 relative"
            >
                <div className="flex items-center justify-between max-w-7xl mx-auto">
                    {/* Track Info - Left Side (hidden on mobile) */}
                    <div className="hidden md:flex items-center gap-3 w-48 lg:w-64">
                        {currentTrack ? (
                            <>
                                <div className="w-12 h-12 rounded-lg bg-white/10 overflow-hidden shrink-0">
                                    {currentTrack.thumbnail ? (
                                        <img
                                            src={currentTrack.thumbnail}
                                            alt={currentTrack.title}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Music className="w-5 h-5 text-white/30" />
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-medium text-white truncate">
                                        {currentTrack.title}
                                    </h4>
                                    <p className="text-xs text-white/50 truncate">
                                        {currentTrack.artist || (currentTrack.type === 'youtube-proxy' ? 'YouTube' : 'Unknown Artist')}
                                    </p>
                                </div>
                            </>
                        ) : (
                            <span className="text-sm text-white/40">No track playing</span>
                        )}
                    </div>

                    {/* Player Controls - Center */}
                    <div className="flex-1 max-w-xl mx-auto">
                        <Player
                            currentTrack={currentTrack}
                            isPlaying={isPlaying}
                            currentTime={uiPosition}
                            duration={currentTrack?.durationSeconds || 0}
                            volume={globalVolume}
                            isMuted={globalVolume === 0}
                            isShuffle={isShuffle}
                            isRepeat={isRepeat}
                            canControl={isHost || roomPermissions.playControl === 'everyone'}
                            roomPermissions={roomPermissions} // Pass for visibility
                            onPlay={() => {
                                if (!hasInteracted) setHasInteracted(true);
                                if (playbackState.audioSource) resumePlayback();
                                else playQueue();
                            }}
                            onPause={() => {
                                pausePlayback();
                            }}
                            onNext={() => nextTrack()} // Use synced nextTrack
                            onPrevious={() => prevTrack()} // Use synced prevTrack
                            onShuffleToggle={toggleShuffle}
                            onRepeatToggle={toggleRepeat}
                            onSeek={(time) => seekTo(time)}
                            onVolumeChange={(val) => updateGlobalVolume(val)}
                        />
                    </div>

                    {/* Volume/Extra - Right Side (hidden on mobile) */}
                    <div className="hidden md:flex items-center justify-end gap-3 w-64 lg:w-80">
                        <div className="flex flex-col w-full gap-2 pl-4">
                            <div className="flex items-center justify-between text-[13px] font-semibold tracking-tight">
                                <div className="flex items-center gap-2 text-white/90">
                                    <Volume2 className="w-4 h-4" />
                                    <span>Volume</span>
                                </div>
                                <span className="text-white/40 text-[11px] font-mono">{Math.round(globalVolume * 100)}%</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => updateGlobalVolume(globalVolume > 0 ? 0 : 1)}
                                    className="text-white/40 hover:text-white transition-colors"
                                >
                                    {globalVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                </button>

                                <div className={`relative flex-1 group py-2 ${!canControlPlay ? 'pointer-events-none opacity-50' : ''}`}>
                                    <input
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.01"
                                        disabled={!canControlPlay}
                                        value={sliderVolume}
                                        onMouseDown={() => { isDraggingVolume.current = true; }}
                                        onMouseUp={() => {
                                            isDraggingVolume.current = false;
                                            updateGlobalVolume(sliderVolume);
                                        }}
                                        onTouchStart={() => { isDraggingVolume.current = true; }}
                                        onTouchEnd={() => {
                                            isDraggingVolume.current = false;
                                            updateGlobalVolume(sliderVolume);
                                        }}
                                        onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            setSliderVolume(val);
                                            // Optional: emit while dragging for real-time feel
                                            updateGlobalVolume(val);
                                        }}
                                        className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-white transition-all hover:bg-white/20"
                                        style={{
                                            background: `linear-gradient(to right, white ${sliderVolume * 100}%, rgba(255, 255, 255, 0.1) ${sliderVolume * 100}%)`,
                                        }}
                                    />
                                    <style jsx>{`
                                            input[type=range]::-webkit-slider-thumb {
                                                appearance: none;
                                                height: 14px;
                                                width: 14px;
                                                border-radius: 50%;
                                                background: white;
                                                cursor: pointer;
                                                box-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
                                                opacity: 0;
                                                transition: opacity 0.2s, transform 0.2s;
                                            }
                                            .group:hover input[type=range]::-webkit-slider-thumb {
                                                opacity: 1;
                                            }
                                            input[type=range]::-moz-range-thumb {
                                                height: 14px;
                                                width: 14px;
                                                border: none;
                                                border-radius: 50%;
                                                background: white;
                                                cursor: pointer;
                                                opacity: 0;
                                                transition: opacity 0.2s;
                                            }
                                            .group:hover input[type=range]::-moz-range-thumb {
                                                opacity: 1;
                                            }
                                        `}</style>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.footer>
                </>
            )}

            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="audio/*"
                multiple
            />
            <input
                type="file"
                ref={playlistInputRef}
                onChange={handlePlaylistChange}
                className="hidden"
                accept="audio/*"
                multiple
            />
            <input
                type="file"
                ref={addTracksToPlaylistRef}
                onChange={handleAddTracksChange}
                className="hidden"
                accept="audio/*"
                multiple
            />
            {/* Playlist Preview Modal */}
            <AnimatePresence>
                {selectedPlaylist && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
                        onClick={() => setSelectedPlaylist(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            onClick={(e) => e.stopPropagation()}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="playlist-preview-title"
                            className="w-full max-w-2xl bg-[#121212] rounded-[2.5rem] overflow-hidden flex flex-col max-h-[85vh] border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)]"
                        >
                            {/* Header Image */}
                            <div className="relative h-64 shrink-0 w-full">
                                {selectedPlaylist.thumbnail ? (
                                    <img src={selectedPlaylist.thumbnail} alt={selectedPlaylist.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-[#22c55e]/20 to-black/80" />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-[#121212]/40 to-transparent" />
                                <div className="absolute top-6 right-6 flex gap-3">
                                    {user?._id === selectedPlaylist.owner && (
                                        <button 
                                            onClick={() => addTracksToPlaylistRef.current?.click()}
                                            className="px-4 py-2 bg-[#22c55e] rounded-full text-white font-bold text-sm hover:scale-105 transition-all shadow-lg"
                                        >
                                            Upload Tracks
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => setSelectedPlaylist(null)} 
                                        aria-label="Close preview"
                                        className="p-3 bg-black/40 backdrop-blur-xl rounded-full text-white/70 hover:text-white hover:scale-110 transition-all border border-white/5"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>
                                <div className="absolute bottom-8 left-10 right-10">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="px-3 py-1 bg-[#22c55e]/20 backdrop-blur-md rounded-full border border-[#22c55e]/30">
                                            <span className="text-[10px] font-black text-[#22c55e] uppercase tracking-widest">{selectedPlaylist.isPublic ? "Public Playlist" : "Private Playlist"}</span>
                                        </div>
                                        <span className="text-white/40 text-[12px] font-bold">•</span>
                                        <span className="text-white/60 text-[12px] font-bold uppercase tracking-wider">{selectedPlaylist.tracks?.length || 0} Tracks</span>
                                    </div>
                                    <h2 id="playlist-preview-title" className="text-4xl font-black text-white leading-tight drop-shadow-2xl">{selectedPlaylist.name}</h2>
                                </div>
                            </div>

                            {/* Tracks List */}
                            <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar">
                                {selectedPlaylist.tracks && selectedPlaylist.tracks.length > 0 ? (
                                    <div className="space-y-1">
                                        <div className="grid grid-cols-[40px_1fr_120px] px-4 py-2 text-[10px] font-black text-white/20 uppercase tracking-[0.2em] border-b border-white/5 mb-2">
                                            <span>#</span>
                                            <span>Title</span>
                                            <span className="text-right">Action</span>
                                        </div>
                                        {selectedPlaylist.tracks.map((t, i) => {
                                            const trackData = t.trackId;
                                            return (
                                                <div key={i} className="grid grid-cols-[40px_1fr_120px] items-center gap-3 p-3 rounded-2xl hover:bg-white/5 transition-all group">
                                                    <div className="flex justify-center text-white/20 font-mono text-sm group-hover:text-[#22c55e] transition-colors">{i + 1}</div>
                                                    <div className="flex items-center gap-4 min-w-0">
                                                        {trackData?.thumbnail ? (
                                                            <img src={trackData.thumbnail} className="w-10 h-10 rounded-xl object-cover shadow-lg" />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5"><Music size={16} className="text-white/20" /></div>
                                                        )}
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-white font-bold text-[14px] truncate group-hover:text-[#22c55e] transition-colors">{trackData?.title || 'Unknown Track'}</p>
                                                            <p className="text-white/30 text-[11px] font-medium mt-0.5">BeatLoom Original</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end">
                                                        {user?._id === selectedPlaylist.owner && (
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); handleRemoveTrack(selectedPlaylist._id, trackData._id); }}
                                                                className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#22c55e]/20"
                                                            >
                                                                <X size={14} className="text-[#22c55e]" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="py-20 text-center flex flex-col items-center">
                                        <Music4 size={48} className="text-white/5 mb-4" />
                                        <p className="text-white/30 font-bold tracking-wide">Empty playlist tracks</p>
                                    </div>
                                )}
                            </div>

                            {/* Action Bar */}
                            <div className="p-8 bg-[#121212] border-t border-white/5 shrink-0">
                                <button
                                    onClick={() => handlePlayPublicPlaylist(selectedPlaylist._id)}
                                    className="w-full py-5 rounded-[1.5rem] bg-[#22c55e] text-black font-black text-lg active:scale-[0.98] transition-all shadow-[0_10px_40px_rgba(30,215,96,0.3)] hover:shadow-[0_15px_50px_rgba(30,215,96,0.4)] hover:scale-[1.01]"
                                >
                                    ADD ALL TO ROOM QUEUE
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Add Queue to Playlist Modal */}
            <AnimatePresence>
                {isAddQueueModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1001] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
                        onClick={() => setIsAddQueueModalOpen(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-md bg-[#121214] border border-white/10 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden"
                        >
                            <h2 className="text-2xl font-black text-white mb-6">Select Playlist</h2>
                            <p className="text-sm text-white/50 mb-6">Choose a playlist to save the current room queue ({audioSources.length} tracks).</p>
                            
                            <div className="flex flex-col gap-3 max-h-60 overflow-y-auto mb-6 pr-2">
                                {playlists.map(playlist => (
                                    <button
                                        key={playlist._id}
                                        onClick={() => {
                                            handleAddRoomQueueToPlaylist(playlist._id);
                                            setIsAddQueueModalOpen(false);
                                        }}
                                        className="flex items-center gap-3 w-full p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-[#22c55e]/30 transition-all text-left group"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-black/50 flex flex-shrink-0 items-center justify-center">
                                            <ListMusic size={18} className="text-[#22c55e]/50 group-hover:text-[#22c55e]" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h4 className="text-white font-bold truncate">{playlist.name}</h4>
                                            <p className="text-xs text-white/40">{playlist.tracks?.length || 0} tracks</p>
                                        </div>
                                    </button>
                                ))}
                                {playlists.length === 0 && (
                                    <div className="text-center py-6 text-white/40 text-sm">
                                        No playlists available. Create one first!
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={() => setIsAddQueueModalOpen(false)}
                                className="w-full py-4 rounded-xl font-bold text-white/50 hover:text-white hover:bg-white/5 transition-all outline-none"
                            >
                                Cancel
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Create Playlist/Import Modal */}
            <AnimatePresence>
                {isCreateModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1001] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
                        onClick={() => setIsCreateModalOpen(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            onClick={(e) => e.stopPropagation()}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="create-playlist-title"
                            className="w-full max-w-md bg-[#121212] border border-white/10 rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                                <ListMusic size={120} />
                            </div>

                            <div className="relative z-10">
                                <h2 id="create-playlist-title" className="text-3xl font-black text-white mb-2">
                                    {createPlaylistType === "import" ? "Import Playlist" : "Create Playlist"}
                                </h2>
                                <p className="text-white/40 text-sm mb-8 font-medium">
                                    {createPlaylistType === "import" 
                                        ? "Review settings for your imported tracks" 
                                        : "Give your new playlist a name and privacy settings"}
                                </p>

                                <div className="space-y-6">
                                    <div>
                                        <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-3 block ml-1">Playlist Name</label>
                                        <input
                                            type="text"
                                            value={newPlaylistName}
                                            onChange={(e) => setNewPlaylistName(e.target.value)}
                                            placeholder="Enter playlist name..."
                                            className="w-full bg-white/5 border border-white/5 focus:border-[#22c55e]/40 rounded-2xl py-4 px-6 text-white text-sm font-bold outline-none transition-all placeholder:text-white/10"
                                            autoFocus
                                        />
                                    </div>

                                    <div className="flex items-center justify-between p-6 bg-white/5 border border-white/5 rounded-2xl">
                                        <div>
                                            <p className="text-sm font-bold text-white">Public Playlist</p>
                                            <p className="text-[11px] text-white/30 font-medium mt-0.5">Allow others to find and play this</p>
                                        </div>
                                        <button 
                                            role="switch"
                                            aria-checked={newPlaylistPublic}
                                            onClick={() => setNewPlaylistPublic(!newPlaylistPublic)}
                                            className={`w-12 h-6 rounded-full relative p-0.5 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-[#22c55e] focus-visible:ring-offset-2 focus-visible:ring-offset-black outline-none ${newPlaylistPublic ? 'bg-[#22c55e]/20' : 'bg-white/10'}`}
                                        >
                                            <div className={`w-5 h-5 bg-[#22c55e] rounded-full shadow-[0_0_10px_rgba(30,215,96,0.5)] transition-all duration-300 ${newPlaylistPublic ? 'translate-x-6' : 'translate-x-0'}`} />
                                        </button>
                                    </div>

                                    <div className="flex gap-4 pt-4">
                                        <button
                                            onClick={() => setIsCreateModalOpen(false)}
                                            className="flex-1 py-4 rounded-2xl bg-white/5 text-white/60 font-black text-sm hover:bg-white/10 hover:text-white transition-all"
                                        >
                                            CANCEL
                                        </button>
                                        <button
                                            disabled={!newPlaylistName || (createPlaylistType === "import" && !createModalFiles)}
                                            onClick={() => {
                                                if (createPlaylistType === "import" && createModalFiles) {
                                                    // Import: upload files and create playlist
                                                    uploadLocalFiles(createModalFiles, newPlaylistName, newPlaylistPublic);
                                                } else if (createPlaylistType === "create") {
                                                    if (createModalFiles && createModalFiles.length > 0) {
                                                        // Files were picked — upload and create
                                                        uploadLocalFiles(createModalFiles, newPlaylistName, newPlaylistPublic);
                                                    } else {
                                                        // No files — create an empty playlist directly
                                                        createEmptyPlaylist(newPlaylistName, newPlaylistPublic);
                                                    }
                                                }
                                                setIsCreateModalOpen(false);
                                                setNewPlaylistName("");
                                                setNewPlaylistPublic(false);
                                                setCreateModalFiles(null);
                                            }}
                                            className="flex-2 py-4 px-8 rounded-2xl bg-[#22c55e] text-black font-black text-sm hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_10px_30px_rgba(30,215,96,0.2)] disabled:opacity-50 disabled:grayscale disabled:hover:scale-100"
                                        >
                                            {createPlaylistType === "import" ? "IMPORT NOW" : "CREATE PLAYLIST"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Add to Playlist Modal */}
            <AnimatePresence>
                {isAddToPlaylistModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1001] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
                        onClick={() => setIsAddToPlaylistModalOpen(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-md bg-[#121212] border border-white/10 rounded-[2.5rem] p-8 shadow-2xl"
                        >
                            <h2 className="text-2xl font-black text-white mb-2">Add to Playlist</h2>
                            <p className="text-white/50 text-sm mb-6">
                                Select a playlist to add "{trackToAdd?.title?.substring(0, 30)}{trackToAdd?.title?.length > 30 ? '...' : ''}"
                            </p>

                            <div className="flex flex-col gap-3 max-h-60 overflow-y-auto mb-6 pr-2">
                                {playlists.length === 0 ? (
                                    <div className="text-center py-8 text-white/40">
                                        No playlists found. Create one first!
                                    </div>
                                ) : (
                                    playlists.map(playlist => (
                                        <button
                                            key={playlist._id}
                                            onClick={() => {
                                                performAddTrackToPlaylist(playlist._id);
                                                setIsAddToPlaylistModalOpen(false);
                                            }}
                                            className="flex items-center gap-3 w-full p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-[#22c55e]/30 transition-all text-left group"
                                        >
                                            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                                                {playlist.thumbnail ? (
                                                    <img src={playlist.thumbnail} alt="" className="w-full h-full object-cover rounded-xl" />
                                                ) : (
                                                    <ListMusic size={20} className="text-white/40" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-white font-bold truncate">{playlist.name}</h3>
                                                <p className="text-white/40 text-sm">{playlist.tracks?.length || 0} tracks</p>
                                            </div>
                                            <div className="w-8 h-8 rounded-full bg-[#22c55e]/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Plus size={16} className="text-[#22c55e]" />
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>

                            <button
                                onClick={() => setIsAddToPlaylistModalOpen(false)}
                                className="w-full py-4 rounded-xl font-bold text-white/50 hover:text-white hover:bg-white/5 transition-all"
                            >
                                Cancel
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Edit Playlist Modal */}
            <AnimatePresence>
                {isEditPlaylistModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[1001] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
                        onClick={() => setIsEditPlaylistModalOpen(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-md bg-[#121212] border border-white/10 rounded-[2.5rem] p-8 shadow-2xl"
                        >
                            <div className="mb-8">
                                <h2 className="text-2xl font-black text-white mb-2">Edit Playlist</h2>
                                <p className="text-white/50 text-sm">Update your playlist details</p>
                            </div>

                            <div className="space-y-4 mb-8">
                                <div>
                                    <label className="block text-white/60 text-xs font-bold uppercase tracking-wider mb-2">Playlist Name</label>
                                    <input
                                        type="text"
                                        value={editPlaylistName}
                                        onChange={(e) => setEditPlaylistName(e.target.value)}
                                        placeholder="Playlist name"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#22c55e]/50 focus:bg-white/[0.08] transition-all"
                                        maxLength={100}
                                    />
                                </div>

                                <div>
                                    <label className="block text-white/60 text-xs font-bold uppercase tracking-wider mb-2">Description</label>
                                    <textarea
                                        value={editPlaylistDescription}
                                        onChange={(e) => setEditPlaylistDescription(e.target.value)}
                                        placeholder="Add a description (optional)"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#22c55e]/50 focus:bg-white/[0.08] transition-all resize-none"
                                        rows={3}
                                        maxLength={1000}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsEditPlaylistModalOpen(false)}
                                    className="flex-1 py-4 rounded-xl font-bold text-white/60 hover:text-white hover:bg-white/5 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSavePlaylistEdit}
                                    disabled={!editPlaylistName.trim()}
                                    className="flex-1 py-4 rounded-xl bg-[#22c55e] text-black font-black text-sm hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:grayscale"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

        </div>
    );
}
