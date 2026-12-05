import axios from "axios";
import { clearAuth, getToken } from "./auth";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
)
  .trim()
  .replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl = error?.config?.url || "";
    const isAuthAttempt =
      reqUrl.includes("/api/auth/login") || reqUrl.includes("/api/auth/register");

    if (status === 401 && !isAuthAttempt && typeof window !== "undefined") {
      clearAuth();
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/register") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = "An unexpected error occurred") {
  const data = error?.response?.data;
  if (!data) {
    return error?.message || fallback;
  }
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => `${e.field ? e.field + ": " : ""}${e.message}`).join("; ");
  }
  if (typeof data.detail === "string") {
    return data.detail;
  }
  if (Array.isArray(data.detail)) {
    return data.detail.map((e) => e.msg || JSON.stringify(e)).join("; ");
  }
  return fallback;
}

export default api;
