const defaultHost =
  typeof window !== "undefined" && window.location.hostname
    ? window.location.hostname
    : "localhost";

export const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || `http://${defaultHost}:8000`;
