/**
 * useRoomSession Hook
 *
 * Manages Socket.IO connection, room joining, and real-time event handling.
 *
 * All-Devices-Loaded flow:
 *  - Server emits "load_audio_source" → client loads audio into WebAudio buffer
 *  - When buffer is ready, this hook emits "audio_source_loaded" back to server
 *  - Server waits for ALL clients to ACK, then emits "play" with precise startTime
 */

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { io } from "socket.io-client";
import { useNtpHeartbeat } from "./useNtpHeartbeat";
import { useSyncStore } from "../lib/syncStore";
import { getSocketUrl } from "../lib/config";
import audioPlayer from "../services/audioPlayerNative"; // CHANGE: Using native HTML5 Audio for better streaming support

export function useRoomSession({ roomId, clientId, username }) {
  const [socket, setSocket] = useState(null);
  const [audioSources, setAudioSources] = useState([]);
  const [playbackState, setPlaybackState] = useState({
    type: "paused",
    audioSource: "",
    isDownloading: false,
    trackPositionSeconds: 0,
    serverTimeToExecute: 0,
  });
  const [globalVolume, setGlobalVolume] = useState(1.0);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [listeners, setListeners] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [pendingYtSource, setPendingYtSource] = useState(null);
  // CHANGE: Added permissions state synced from server
  const [permissions, setPermissions] = useState({
    playControl: 'admin',
    pauseControl: 'everyone',
    seekControl: 'admin',
    skipControl: 'admin'
  });

  // Holds the pending YouTube ACK context so signalYtReady can fire it
  const pendingYtAckRef = useRef(null);

  // Pending load request: track which audio we need to preload
  const pendingLoadRef = useRef(null);

  // CHANGE: Ref to track latest audioSources for socket event handlers
  const audioSourcesRef = useRef(audioSources);
  useEffect(() => {
    audioSourcesRef.current = audioSources;
  }, [audioSources]);

  const offsetEstimate = useSyncStore((state) => state.offsetEstimate || 0);
  const roundTripEstimate = useSyncStore((state) => state.roundTripEstimate || 0);
  const loadAudioBuffer = useSyncStore((state) => state.loadAudioBuffer);
  const getApiUrl = useSyncStore(() => null); // unused — just for reference

  const ntpStats = { offset: offsetEstimate, rtt: roundTripEstimate };

  // Hook up the NTP heartbeat for clock synchronization
  const { startHeartbeat, stopHeartbeat } = useNtpHeartbeat({
    socket,
    onConnectionStale: () => console.warn("[NTP] Connection appears stale"),
  });

  // CHANGE: Sync syncStore offset back to audioPlayer for clock correction
  const effectiveOffset = useSyncStore((state) => state.getEffectiveOffset());
  useEffect(() => {
    if (typeof effectiveOffset === 'number') {
      audioPlayer.setTimeOffset(effectiveOffset);
    }
  }, [effectiveOffset]);


  useEffect(() => {
    if (!roomId || !clientId) return;

    const socketUrl = getSocketUrl();
    console.log("[Socket] Initializing connection to:", socketUrl);

    const newSocket = io(socketUrl, {
      transports: ["polling", "websocket"],
      auth: {
        token: localStorage.getItem("token")
      },
      query: { roomId, clientId, username },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    // ── Connection ─────────────────────────────────────────────────────────
    newSocket.on("connect", () => {
      console.log("[Socket] Connected:", newSocket.id);
      setIsConnected(true);

      // Join the room
      newSocket.emit("join_room", { roomId, participantId: clientId }, (res) => {
        if (res?.success) {
          console.log("[Socket] Joined room:", roomId);
        } else {
          console.error("[Socket] Join failed:", res?.message);
        }
      });
    });

    newSocket.on("disconnect", (reason) => {
      console.log("[Socket] Disconnected:", reason);
      setIsConnected(false);
    });

    newSocket.on("connect_error", (err) => {
      console.error("[Socket] Connection error:", err.message);
    });

    // ── user_joined: separate from sync_state to avoid playback resets ──
    newSocket.on("user_joined", (data) => {
      if (data.users) {
        const rawRtt = useSyncStore.getState().roundTripEstimate;
        setListeners(
          data.users.map((u) => ({
            clientId: u.participantId,
            username: u.username || (u.participantId.startsWith("client-")
              ? "User-" + u.participantId.slice(-4)
              : "User"),
            isAdmin: u.isAdmin || false,
            rtt: (typeof rawRtt === 'number' && !isNaN(rawRtt)) ? rawRtt : 50,
          }))
        );
      }
    });

    // ── sync_state: full room state broadcast ──────────────────────────────
    newSocket.on("sync_state", (state) => {
      let audioSourcesList = state.audioSources || [];
      if (state.audioSources) setAudioSources(state.audioSources);

      if (state.users) {
        const rawRtt = useSyncStore.getState().roundTripEstimate;
        setListeners(
          state.users.map((u) => ({
            clientId: u.participantId,
            username: u.username || (u.participantId.startsWith("client-")
              ? "User-" + u.participantId.slice(-4)
              : "User"),
            isAdmin: u.isAdmin || state.hostId === u.participantId,
            rtt: (typeof rawRtt === 'number' && !isNaN(rawRtt)) ? rawRtt : 50,
          }))
        );
      }

      const currentAudio = state.currentAudio || "";
      const currentSource = audioSourcesList.find(s => s.url === currentAudio);

      setPlaybackState((prev) => ({
        ...prev,
        type: state.isPlaying ? "playing" : "paused",
        audioSource: currentAudio || prev.audioSource || "",
        isDownloading: currentSource?.isDownloading || false,
        trackPositionSeconds: typeof state.currentPosition === 'number' ? state.currentPosition / 1000 : prev.trackPositionSeconds,
        serverTimeToExecute: state.startTime || 0,
      }));

      // CHANGE: Sync permissions from server state
      if (state.permissions) {
        setPermissions(state.permissions);
      }

      if (typeof state.isShuffle === 'boolean') setIsShuffle(state.isShuffle);
      if (typeof state.isRepeat === 'boolean') setIsRepeat(state.isRepeat);
    });

    // ── load_audio_source: server asks us to preload audio ─────────────────
    // This is Phase 1 of the all-devices coordination.
    newSocket.on("load_audio_source", async ({ audioSource, position, isDownloading }) => {
      console.log("[Socket] load_audio_source:", audioSource, "isDownloading:", isDownloading);
      pendingLoadRef.current = audioSource;

      const isYtUrl = audioSource && (audioSource.includes("youtube.com") || audioSource.includes("youtu.be"));
      const isCloudinaryUrl = audioSource && (audioSource.includes("cloudinary.com") || audioSource.includes("res.cloudinary.com"));

      if (isYtUrl || isCloudinaryUrl) {
        // Streaming URLs (YouTube proxy or Cloudinary) - PRELOAD them using audioPlayerNative
        console.log("[Socket] Preloading Streaming URL (YouTube/Cloudinary)...");
        try {
          const trackMeta = audioSourcesRef.current?.find(s => s.url === audioSource) || { audioUrl: audioSource, id: "preload" };
          trackMeta.audioUrl = trackMeta.audioUrl || trackMeta.url;
          await audioPlayer.preloadTrack(trackMeta);
          console.log("[Socket] Preload complete, signaling ready");
        } catch (err) {
          console.warn("[Socket] Preload failed (will signal anyway):", err.message);
        }
        newSocket.emit("audio_source_loaded", { roomId });
      } else if (audioSource && !isDownloading) {
        // Local file - fallback webAudio preload
        try {
          await loadAudioBuffer(audioSource);
          console.log("[Socket] WebAudio preloaded, signaling ready");
        } catch (err) {
          console.warn("[Socket] Preload failed (will signal anyway):", err.message);
        }
        newSocket.emit("audio_source_loaded", { roomId });
      } else {
        // Still downloading or unknown — ACK immediately (server will handle)
        newSocket.emit("audio_source_loaded", { roomId });
      }

      pendingLoadRef.current = null;
    });

    // ── play: server says start playing NOW (at precise startTime) ─────────
    // CHANGE: Also bridge to audioPlayer for AudioPlayer component sync
    newSocket.on("play", (data) => {
      console.log("[Socket] Play command:", {
        audio: data.currentAudio,
        position: data.position,
        startIn: data.startTime ? data.startTime - Date.now() : "N/A",
      });

      // Find if this source is still downloading using our current audioSources state
      // We use the functional setter to ensure we have the latest audioSources if possible,
      // but here we can just rely on the fact that sync_state usually arrives before or around play.
      setPlaybackState((prev) => {
        // We need audioSources here, but it's a state variable.
        // Since this is inside useEffect, we can't easily get the LATEST audioSources without a ref.
        // However, audioSources is in the dependency array or we use the state from the previous render.
        // Actually, it's better to just trust the source metadata if it was in the data.
        return {
          type: "playing",
          audioSource: data.currentAudio || "",
          isDownloading: data.isDownloading || false, // Server should ideally send this
          trackPositionSeconds: (data.position ?? 0) / 1000,
          serverTimeToExecute: data.startTime ?? Date.now(),
        };
      });

      // CHANGE: Bridge to audioPlayer for AudioPlayer component
      const currentSource = audioSourcesRef.current.find(s => s.url === data.currentAudio);
      if (currentSource) {
        console.log("[useRoomSession] Bridging play to audioPlayer:", currentSource.title);
        audioPlayer.externalPlay(data.currentAudio, (data.position ?? 0) / 1000, {
          id: currentSource.id,
          title: currentSource.title,
          thumbnail: currentSource.thumbnail,
          durationSeconds: currentSource.durationSeconds,
        }, data.startTime);
      } else {
        // Fallback: try to play with minimal metadata if source not found
        console.warn("[useRoomSession] Source not in cache, playing with minimal metadata:", data.currentAudio);
        audioPlayer.externalPlay(data.currentAudio, (data.position ?? 0) / 1000, {
          id: 'unknown',
          title: 'Unknown Track',
          durationSeconds: 0,
        }, data.startTime);
      }
    });

    // ── pause: server says stop ─────────────────────────────────────────────
    // CHANGE: Also bridge to audioPlayer for AudioPlayer component sync
    newSocket.on("pause", (data) => {
      console.log("[Socket] Pause command:", data);
      setPlaybackState({
        type: "paused",
        audioSource: data.currentAudio || "",
        trackPositionSeconds: (data.currentPosition ?? 0) / 1000,
        serverTimeToExecute: 0,
      });

      // CHANGE: Bridge to audioPlayer
      audioPlayer.externalPause();
    });

    // ── seek: server updated position while paused ─────────────────────────
    // CHANGE: Also bridge to audioPlayer for AudioPlayer component sync
    newSocket.on("seek", (data) => {
      if (!data.isPlaying) {
        setPlaybackState((prev) => ({
          ...prev,
          trackPositionSeconds: (data.position ?? 0) / 1000,
          type: "paused",
          serverTimeToExecute: 0,
        }));
      }

      // CHANGE: Bridge to audioPlayer
      audioPlayer.externalSeek((data.position ?? 0) / 1000);
    });

    // ── room_deleted ───────────────────────────────────────────────────────
    newSocket.on("room_deleted", () => {
      console.warn("[Socket] Room was deleted");
    });

    // CHANGE: Listen for permission updates from server
    newSocket.on("permissions_updated", (newPermissions) => {
      console.log("[Socket] Permissions updated:", newPermissions);
      setPermissions(newPermissions);
    });

    // ── volume_updated: synced global volume ────────────────────────────────
    newSocket.on("volume_updated", ({ volume }) => {
      console.log("[Socket] Volume updated:", volume);
      setGlobalVolume(volume);
      audioPlayer.setVolume(volume);
    });

    newSocket.on("shuffle_updated", ({ isShuffle: val }) => {
      console.log("[Socket] Shuffle updated:", val);
      setIsShuffle(val);
    });

    newSocket.on("repeat_updated", ({ isRepeat: val }) => {
      console.log("[Socket] Repeat updated:", val);
      setIsRepeat(val);
    });

    setSocket(newSocket);

    // ── Chat & Notifications ──────────────────────────────────────────────
    newSocket.on("new_message", (msg) => {
      setMessages(prev => [...prev, msg].slice(-100)); // Keep last 100
    });

    return () => {
      newSocket.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [roomId, clientId, username]);

  // ── playQueue: host triggers play for a track at a given index ───────────
  const playQueue = useCallback(
    (index = 0) => {
      if (!socket?.connected) return;
      if (audioSources.length > index) {
        socket.emit("play", {
          roomId,
          currentAudio: audioSources[index].url,
          position: 0,
        });
      }
    },
    [socket, audioSources, roomId]
  );

  // ── playTrack: host triggers play for a specific URL ────────────────────
  const playTrack = useCallback(
    (url, position = 0) => {
      if (!socket?.connected) return;
      socket.emit("play", { roomId, currentAudio: url, position });
    },
    [socket, roomId]
  );

  // ── loadTrack: host ONLY loads a track without playing ────────────────────
  const loadTrack = useCallback(
    (url) => {
      if (!socket?.connected) return;
      socket.emit("load_track", { roomId, currentAudio: url });
    },
    [socket, roomId]
  );

  // ── pausePlayback ────────────────────────────────────────────────────────
  const pausePlayback = useCallback(() => {
    if (!socket?.connected) return;
    socket.emit("pause", { roomId });
  }, [socket, roomId]);

  // FIX: Resume playback from current position — server expects milliseconds
  const resumePlayback = useCallback(() => {
    if (!socket?.connected) return;
    // Convert seconds → milliseconds for server protocol
    const currentPositionMs = (playbackState.trackPositionSeconds || 0) * 1000;
    socket.emit("play", {
      roomId,
      currentAudio: playbackState.audioSource,
      position: currentPositionMs,
    });
  }, [socket, roomId, playbackState.audioSource, playbackState.trackPositionSeconds]);

  // ── seekTo ───────────────────────────────────────────────────────────────
  const seekTo = useCallback(
    (positionSeconds) => {
      if (!socket?.connected) return;
      // Convert seconds → milliseconds for server protocol
      const positionMs = positionSeconds * 1000;
      socket.emit("seek", { roomId, position: positionMs });
    },
    [socket, roomId]
  );

  // ── nextTrack ────────────────────────────────────────────────────────────
  const nextTrack = useCallback(() => {
    if (!socket?.connected) return;
    socket.emit("next_track", { roomId });
  }, [socket, roomId]);

  // ── prevTrack ────────────────────────────────────────────────────────────
  const prevTrack = useCallback(() => {
    if (!socket?.connected) return;
    socket.emit("prev_track", { roomId });
  }, [socket, roomId]);

  const toggleShuffle = useCallback(() => {
    if (!socket?.connected) return;
    socket.emit("toggle_shuffle", { roomId });
  }, [socket, roomId]);

  const toggleRepeat = useCallback(() => {
    if (!socket?.connected) return;
    socket.emit("toggle_repeat", { roomId });
  }, [socket, roomId]);

  const updateGlobalVolume = useCallback((volume) => {
    if (!socket?.connected) return;
    socket.emit("update_volume", { roomId, volume });
  }, [socket, roomId]);

  const sendMessage = useCallback((message) => {
    if (!socket?.connected) return;
    socket.emit("send_message", { roomId, message });
  }, [socket, roomId]);

  // CHANGE: Function to update room permissions (host only)
  const updatePermissions = useCallback((newPermissions) => {
    if (!socket?.connected) return;
    socket.emit("update_permissions", { roomId, permissions: newPermissions });
  }, [socket, roomId]);

  // Called by WebAudioEngine when the YouTube IFrame is fully ready.
  // Sends the deferred audio_source_loaded ACK to the server.
  const signalYtReady = useCallback(() => {
    if (!pendingYtAckRef.current) return;
    const { socket: s, roomId: r, timeout } = pendingYtAckRef.current;
    clearTimeout(timeout);
    s.emit("audio_source_loaded", { roomId: r });
    console.log("[Socket] YouTube IFrame ready — ACK sent");
    pendingYtAckRef.current = null;
    setPendingYtSource(null);
  }, []);

  // --- FIX: Client-side auto-next fallback ---
  // When track ends locally, signal server to advance. Server has its own
  // autoNextTimeout guard, so duplicate emits are harmless.
  useEffect(() => {
    if (!audioPlayer) return;

    audioPlayer.onEnd = (track) => {
      console.log("[AudioPlayer] Track ended locally:", track?.title);

      // FIX: listeners store 'clientId' not 'participantId'
      const self = listeners.find(u => u.clientId === clientId);
      const isHostUser = self?.isAdmin;
      const canSkip = isHostUser || permissions?.skipControl === 'everyone';

      if (canSkip && socket?.connected) {
        console.log("[useRoomSession] Auto-triggering next track (Client Fallback)");
        socket.emit("next_track", { roomId });
      } else if (socket?.connected) {
        // Even non-hosts signal track_ended so server can use its own timer
        console.log("[useRoomSession] Signaling track ended to server");
        socket.emit("track_ended", { roomId, url: track?.url });
      }
    };

    return () => {
      audioPlayer.onEnd = null;
    };
  }, [audioPlayer, socket, roomId, listeners, clientId, permissions]);

  return {
    socket,
    isConnected,
    audioSources,
    playbackState,
    globalVolume,
    listeners,
    messages,
    ntpStats,
    playQueue,
    playTrack,
    loadTrack,
    pausePlayback,
    resumePlayback, // CHANGE: Added for pause/resume fix
    seekTo,
    nextTrack,
    prevTrack,
    sendMessage,
    updateGlobalVolume, // Sync volume for everyone
    isShuffle,
    isRepeat,
    toggleShuffle,
    toggleRepeat,
    pendingYtSource,
    signalYtReady,
    // CHANGE: Expose permissions and update function
    permissions,
    updatePermissions,
  };
}
