import { logger } from "./logger.js";

/**
 * Wraps socket handler with error handling
 * Prevents crashes and ensures clean error logging
 * @param {Function} handler - Socket event handler
 * @param {string} eventName - Event name for logging
 * @returns {Function} Wrapped handler
 */
export const safeHandler = (handler, eventName) => {
  return async (socket, ...args) => {
    try {
      await handler(socket, ...args);
    } catch (error) {
      logger.error(`[SOCKET_ERROR] event=${eventName} user=${socket.id} message="${error.message}"`, {
        error: error.stack,
      });

      // Emit error to client
      socket.emit("socket_error", {
        event: eventName,
        message: error.message || "Internal server error",
        timestamp: Date.now(),
      });
    }
  };
};

/**
 * Throttle function calls to prevent spam
 * @param {Function} fn - Function to throttle
 * @param {number} delay - Minimum delay between calls in ms
 * @returns {Function} Throttled function
 */
export const throttle = (fn, delay) => {
  const lastCallTime = new Map();

  return function (key, ...args) {
    const now = Date.now();
    const lastTime = lastCallTime.get(key) || 0;

    if (now - lastTime >= delay) {
      lastCallTime.set(key, now);
      return fn.apply(this, args);
    }

    return null;
  };
};

/**
 * Create structured log object
 * @param {string} event - Event name
 * @param {Object} data - Log data
 * @returns {Object} Structured log object
 */
export const createLogEntry = (event, data = {}) => {
  return {
    event,
    timestamp: new Date().toISOString(),
    ...data,
  };
};
