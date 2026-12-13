import axios from "axios";
import { cachedAdapter, clearRequestCache, isCacheable } from "./requestCache";

const api = axios.create({
  // Set VITE_API_URL in .env to point at another server (test, local); the live server is the default
  baseURL: import.meta.env.VITE_API_URL || "https://backup-qshopn-render.onrender.com",
//  baseURL: "https://api.qshopn.com", 
//  baseURL: "http://localhost:8080",
  withCredentials: true,
});

let refreshPromise = null;

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config;
    const isAuthRequest =
      originalRequest?.url?.includes("/auth/login") ||
      originalRequest?.url?.includes("/auth/admin/login") ||
      originalRequest?.url?.includes("/auth/refresh");

    if (err.response?.status === 401 && !isAuthRequest && !originalRequest?._retry) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = api.post("/auth/refresh").finally(() => {
            refreshPromise = null;
          });
        }
        await refreshPromise;
        return api(originalRequest);
      } catch (refreshErr) {
        localStorage.removeItem("role");
        localStorage.removeItem("email");
        localStorage.removeItem("fullName");
        localStorage.removeItem("token");
        const isAdminPath = window.location.pathname.startsWith("/admin");
        const targetLogin = isAdminPath ? "/admin/login" : "/login";
        if (window.location.pathname !== targetLogin) {
          window.location.href = targetLogin;
        }
        return Promise.reject(refreshErr);
      }
    }

    // signed out or not allowed: forget everything that was remembered
    if (err.response?.status === 401 || err.response?.status === 403) clearRequestCache();

    return Promise.reject(err);
  }
);

api.interceptors.request.use(
  (config) => {
    // JWT is carried via HttpOnly cookie (withCredentials: true)
    // For FormData uploads, ensure Content-Type is completely deleted so browser sets boundary
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
      delete config.headers["content-type"];
      if (config.headers && typeof config.headers.delete === "function") {
        config.headers.delete("Content-Type");
        config.headers.delete("content-type");
      }
    }
    // Recently read owner/admin data is answered from memory; any change forgets it (see requestCache.js)
    if (isCacheable(config)) {
      config.baseAdapter ??= config.adapter;
      config.adapter = cachedAdapter(axios.getAdapter(config.baseAdapter));
    } else if ((config.method || "get").toLowerCase() !== "get") {
      clearRequestCache();
    }
    return config;
  },
  (error) => Promise.reject(error)
);



export default api;
