import axios from "axios";
import { sessionCleared, sessionSet, store } from "../redux/store";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const csrfToken = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("csrfToken="))
    ?.slice("csrfToken=".length);
  if (csrfToken && !["get", "head", "options"].includes(config.method?.toLowerCase())) {
    config.headers["x-csrf-token"] = decodeURIComponent(csrfToken);
  }
  return config;
});

let refreshing;
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original?._retry || original?.url?.includes("/auth/")) {
      throw error;
    }
    original._retry = true;
    refreshing ||= api.post("/auth/refresh").finally(() => { refreshing = null; });
    try {
      const { data } = await refreshing;
      store.dispatch(sessionSet(data));
      return api(original);
    } catch (refreshError) {
      store.dispatch(sessionCleared());
      throw refreshError;
    }
  }
);
