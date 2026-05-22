import { Notification } from "../models/index.js";

let io;
export const bindNotificationSocket = (socketServer) => {
  io = socketServer;
};

export async function notify(input) {
  const notification = await Notification.create(input);
  if (io) io.to(`user:${input.user}`).emit("notification:new", notification);
  return notification;
}
