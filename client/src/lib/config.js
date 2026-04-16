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

  const envApi    = process.env.NEXT_PUBLIC_API_URL;
  const envSocket = process.env.NEXT_PUBLIC_SOCKET_URL;

  // 1. Explicit env vars (Highest Priority for Production/Vercel)
  if (envApi || envSocket) {
    cachedUrls = {
      apiUrl:    trimTrailingSlash(envApi || envSocket),
      socketUrl: trimTrailingSlash(envSocket || envApi),
    };
    return cachedUrls;
  }

  // 2. Browser detection (Fallback for Local/LAN testing only)
  if (typeof window !== "undefined") {
    const { protocol, hostname } = window.location;

    // ONLY use port 5000 if we are on localhost or a local IP
    const isLocal = hostname === "localhost" || hostname === "127.0.0.1" || hostname.startsWith("192.168.");
    
    if (isLocal) {
      const serverUrl = `${protocol}//${hostname}:5000`;
      cachedUrls = {
        apiUrl: serverUrl,
        socketUrl: serverUrl,
      };
      return cachedUrls;
    }

    // If on a production domain (Vercel) but no Env Var set, 
    // we cannot guess the Render URL safely. 
    // We default to the current origin but omit the port, assuming same-origin proxy
    const fallbackUrl = `${protocol}//${hostname}`;
    cachedUrls = {
      apiUrl: fallbackUrl,
      socketUrl: fallbackUrl,
    };
    return cachedUrls;
  }

  // 3. Last resort
  cachedUrls = {
    apiUrl: "http://localhost:5000",
    socketUrl: "http://localhost:5000",
  };
  return cachedUrls;
};

export const getApiUrl    = () => resolveUrls().apiUrl;
export const getSocketUrl = () => resolveUrls().socketUrl;
export const getGoogleClientId = () => process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
