import { io } from "socket.io-client";
import { store } from "../redux/store";

let socket;
export function getSocket() {
  const user = store.getState().auth.user;
  if (!user) return null;
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
      withCredentials: true,
      autoConnect: true
    });
  }
  return socket;
}
