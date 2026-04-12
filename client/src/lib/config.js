/**
 * Runtime URL resolution.
 *
 * Priority order:
 *  1. Explicit env vars (NEXT_PUBLIC_API_URL / NEXT_PUBLIC_SOCKET_URL)
 *  2. Auto-detect from browser location (same-origin → same server, works for
 *     LAN testing where client and server run on the same machine/IP)
 *  3. Hardcoded localhost:5000 fallback for bare local dev
 */

let cachedUrls = null;

const trimTrailingSlash = (v) => v.replace(/\/$/, "");

const resolveUrls = () => {
  if (cachedUrls) return cachedUrls;

  const envApi    = process.env.NEXT_PUBLIC_API_URL    || process.env.NEXT_PUBLIC_SOCKET_URL;
  const envSocket = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL;

  // 1. Explicit env vars (set in .env.local for local dev or CI/CD for prod)
  if (envApi && envSocket) {
    cachedUrls = {
      apiUrl:    trimTrailingSlash(envApi),
      socketUrl: trimTrailingSlash(envSocket),
    };
    return cachedUrls;
  }

  // 2. Browser available — try same-origin (only useful if client & server are
  //    served from same port, e.g. a monorepo dev proxy)
  if (typeof window !== "undefined") {
    const { protocol, hostname } = window.location;

    // If running on Next.js dev server (port 3000), point to the API server
    // on port 5000 on the same machine.
    const serverUrl = `${protocol}//${hostname}:5000`;
    cachedUrls = {
      apiUrl:    serverUrl,
      socketUrl: serverUrl,
    };
    return cachedUrls;
  }

  // 3. SSR / unknown — safe fallback
  cachedUrls = {
    apiUrl:    "http://localhost:5000",
    socketUrl: "http://localhost:5000",
  };
  return cachedUrls;
};

export const getApiUrl    = () => resolveUrls().apiUrl;
export const getSocketUrl = () => resolveUrls().socketUrl;
