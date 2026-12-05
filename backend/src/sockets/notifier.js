let socketServer;

export function setSocketServer(io) {
  socketServer = io;
}

export function userRoom(userId) {
  return `user:${userId}`;
}

export function notifyUsers(userIds, event, payload) {
  socketServer?.to(userIds.map(userRoom)).emit(event, payload);
}

export function disconnectUser(userId) {
  socketServer?.in(userRoom(userId)).disconnectSockets(true);
}
