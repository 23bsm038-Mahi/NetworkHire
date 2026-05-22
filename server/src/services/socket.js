import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { env } from "../config/env.js";
import { Message } from "../models/index.js";
import { bindNotificationSocket, notify } from "./notifications.js";

export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true }
  });

  io.use((socket, next) => {
    try {
      const cookies = Object.fromEntries((socket.handshake.headers.cookie || "")
        .split(";")
        .map((cookie) => cookie.trim().split("="))
        .filter(([key, value]) => key && value)
        .map(([key, ...value]) => [key, decodeURIComponent(value.join("="))]));
      const token = socket.handshake.auth.token || cookies.accessToken;
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
      socket.userId = payload.sub;
      next();
    } catch {
      next(new Error("Unauthorized socket"));
    }
  });

  const online = new Map();
  io.on("connection", (socket) => {
    socket.join(`user:${socket.userId}`);
    online.set(socket.userId, (online.get(socket.userId) || 0) + 1);
    io.emit("presence:update", { userId: socket.userId, online: true });
    socket.on("message:send", async ({ recipient, body }, done = () => {}) => {
      if (!recipient || !body?.trim()) return done({ ok: false, message: "Recipient and body required" });
      const message = await Message.create({ sender: socket.userId, recipient, body: body.trim() });
      io.to(`user:${recipient}`).emit("message:new", message);
      await notify({
        user: recipient,
        actor: socket.userId,
        type: "message",
        title: "New message",
        body: body.trim().slice(0, 120),
        link: "/messages"
      });
      done({ ok: true, message });
    });
    socket.on("message:typing", ({ recipient, typing }) => {
      if (recipient) io.to(`user:${recipient}`).emit("message:typing", { userId: socket.userId, typing: Boolean(typing) });
    });
    socket.on("message:seen", async ({ messageId }) => {
      const message = await Message.findOneAndUpdate(
        { _id: messageId, recipient: socket.userId },
        { seenAt: new Date() },
        { new: true }
      );
      if (message) io.to(`user:${message.sender}`).emit("message:seen", message);
    });
    socket.on("disconnect", () => {
      const count = (online.get(socket.userId) || 1) - 1;
      if (count <= 0) {
        online.delete(socket.userId);
        io.emit("presence:update", { userId: socket.userId, online: false });
      } else online.set(socket.userId, count);
    });
  });

  bindNotificationSocket(io);
  return io;
}
