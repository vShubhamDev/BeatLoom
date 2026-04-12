/**
 * useNtpHeartbeat Hook
 * 
 * Manages periodic NTP probe pair requests for clock synchronization.
 * - Starts fast (500ms) until synced, then slows down (5000ms)
 * - Detects connection staleness via response timeout
 * - Automatically restarts on reconnection
 */

import { useCallback, useEffect, useRef } from 'react';
import { useSyncStore } from '../lib/syncStore';
import { 
  NTP_CONSTANTS, 
  sendProbePair, 
  createMeasurement, 
  validateProbePair 
} from '../lib/ntpSync';

/**
 * @param {Object} params
 * @param {Object} params.socket - Socket.IO socket instance
 * @param {Function} [params.onConnectionStale] - Called when connection appears stale
 */
export function useNtpHeartbeat({ socket, onConnectionStale }) {
  const ntpTimerRef = useRef(null);
  const lastNtpRequestTime = useRef(null);
  
  const isSynced = useSyncStore((state) => state.isSynced);
  const roundTripEstimate = useSyncStore((state) => state.roundTripEstimate);
  const nudgeOffsetMs = useSyncStore((state) => state.nudgeOffsetMs);
  const addMeasurement = useSyncStore((state) => state.addMeasurement);
  const resetSync = useSyncStore((state) => state.resetSync);

  /**
   * Schedule next NTP request
   */
  const scheduleNextRequest = useCallback(function scheduleNextRequestImpl() {
    if (ntpTimerRef.current) {
      clearTimeout(ntpTimerRef.current);
    }

    // Use fast interval until synced
    const interval = isSynced 
      ? NTP_CONSTANTS.STEADY_STATE_INTERVAL_MS 
      : NTP_CONSTANTS.INITIAL_INTERVAL_MS;

    ntpTimerRef.current = setTimeout(() => {
      // Check for timeout before sending new request
      if (
        lastNtpRequestTime.current && 
        Date.now() - lastNtpRequestTime.current > NTP_CONSTANTS.RESPONSE_TIMEOUT_MS
      ) {
        console.error('[NTP] Request timed out - connection may be stale');
        onConnectionStale?.();
        return;
      }

      lastNtpRequestTime.current = Date.now();
      
      sendProbePair({
        socket,
        currentRTT: roundTripEstimate || undefined,
        nudgeMs: nudgeOffsetMs || undefined,
      });

      scheduleNextRequestImpl();
    }, interval);
  }, [socket, isSynced, roundTripEstimate, nudgeOffsetMs, onConnectionStale]);

  /**
   * Handle NTP response from server
   */
  const handleNtpResponse = useCallback((data) => {
    lastNtpRequestTime.current = null;

    const measurement = createMeasurement(data);

    // Validate probe pair if using coded probes
    if (data.probeGroupId !== undefined && data.probeGroupIndex !== undefined) {
      const validMeasurement = validateProbePair({
        measurement,
        probeGroupId: data.probeGroupId,
        probeGroupIndex: data.probeGroupIndex,
      });

      if (validMeasurement) {
        addMeasurement(validMeasurement);
      }
    } else {
      // Simple NTP (no coded probes)
      addMeasurement(measurement);
    }
  }, [addMeasurement]);

  /**
   * Start heartbeat
   */
  const startHeartbeat = useCallback(() => {
    if (!socket?.connected) return;
    scheduleNextRequest();
  }, [socket, scheduleNextRequest]);

  /**
   * Stop heartbeat
   */
  const stopHeartbeat = useCallback(() => {
    if (ntpTimerRef.current) {
      clearTimeout(ntpTimerRef.current);
      ntpTimerRef.current = null;
    }
    lastNtpRequestTime.current = null;
  }, []);

  // Setup socket listeners
  useEffect(() => {
    if (!socket) return;

    const handleConnect = () => {
      resetSync();
      startHeartbeat();
    };

    const handleDisconnect = () => {
      stopHeartbeat();
      resetSync();
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('ntp_response', handleNtpResponse);

    // Start immediately if already connected
    if (socket.connected) {
      startHeartbeat();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('ntp_response', handleNtpResponse);
      stopHeartbeat();
    };
  }, [socket, handleNtpResponse, startHeartbeat, stopHeartbeat, resetSync]);

  return {
    startHeartbeat,
    stopHeartbeat,
  };
}
