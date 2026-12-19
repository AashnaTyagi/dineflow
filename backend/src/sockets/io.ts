import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { verifyAccessToken } from '../utils/jwt.js';

let ioInstance: Server | null = null;

export const initSocket = (server: HttpServer): Server => {
  const io = new Server(server, {
    cors: {
      origin: env.clientOrigins,
      credentials: true,
    },
  });

  // Staff sockets authenticate with JWT and join their restaurant room.
  // Guests on the public QR menu may join a table-specific read-only room.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (token) {
      try {
        const payload = verifyAccessToken(token);
        socket.data.user = payload;
        socket.data.restaurantId = payload.restaurantId;
        next();
        return;
      } catch {
        next(new Error('Invalid socket auth token'));
        return;
      }
    }

    const publicTableId = socket.handshake.auth?.tableId as string | undefined;
    if (publicTableId) {
      socket.data.publicTableId = publicTableId;
      next();
      return;
    }

    next(new Error('Socket authentication required'));
  });

  io.on('connection', (socket) => {
    if (socket.data.restaurantId) {
      void socket.join(`restaurant:${socket.data.restaurantId}`);
    }
    if (socket.data.publicTableId) {
      void socket.join(`table:${socket.data.publicTableId}`);
    }
  });

  ioInstance = io;
  return io;
};

export const emitToRestaurant = (restaurantId: string, event: string, payload: unknown): void => {
  ioInstance?.to(`restaurant:${restaurantId}`).emit(event, payload);
};

export const emitToTable = (tableId: string, event: string, payload: unknown): void => {
  ioInstance?.to(`table:${tableId}`).emit(event, payload);
};
