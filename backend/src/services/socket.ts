import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { AuthPayload } from '../middleware/auth.js';
import { updateRiderGeoLocation } from './geoMatcher.service.js';

let ioInstance: SocketIOServer | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return next(new Error('UNAUTHORIZED'));
    }

    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthPayload;
      socket.data.user = payload;
      return next();
    } catch {
      return next(new Error('TOKEN_EXPIRED'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const user = socket.data.user as AuthPayload;
    socket.join(`user:${user.sub}`);

    if (user.role === 'ADMIN' || user.role === 'SUBADMIN') {
      socket.join('admin:ops');
    }

    socket.on('trip:join', (tripId: string) => {
      if (tripId) socket.join(`trip:${tripId}`);
    });

    socket.on('trip:leave', (tripId: string) => {
      if (tripId) socket.leave(`trip:${tripId}`);
    });

    socket.on(
      'rider:location',
      async (payload: {
        lat: number;
        lng: number;
        heading?: number;
        vehicleType?: string;
        activeRideId?: string;
      }) => {
        if (typeof payload?.lat !== 'number' || typeof payload?.lng !== 'number') return;
        await updateRiderGeoLocation(
          user.sub,
          payload.lat,
          payload.lng,
          payload.heading ?? 0,
          payload.vehicleType ?? 'BIKE'
        );

        const locationEvent = {
          riderId: user.sub,
          rideId: payload.activeRideId,
          lat: payload.lat,
          lng: payload.lng,
          heading: payload.heading ?? 0,
          vehicleType: payload.vehicleType ?? 'BIKE',
          timestamp: Date.now(),
        };

        if (payload.activeRideId) {
          ioInstance?.to(`trip:${payload.activeRideId}`).emit('ride:location', locationEvent);
        }
        ioInstance?.to('admin:ops').emit('rider:location', locationEvent);
      }
    );

    socket.on('trip:chat', (payload: { tripId: string; text: string }) => {
      if (!payload?.tripId || !payload?.text?.trim()) return;
      ioInstance?.to(`trip:${payload.tripId}`).emit('trip:chat', {
        tripId: payload.tripId,
        senderId: user.sub,
        senderRole: user.role,
        text: payload.text.trim(),
        timestamp: Date.now(),
      });
    });
  });

  return ioInstance;
}

export function getIO(): SocketIOServer | null {
  return ioInstance;
}

export function emitToUser(userId: string, event: string, data: unknown) {
  ioInstance?.to(`user:${userId}`).emit(event, data);
}

export function emitToTrip(tripId: string, event: string, data: unknown) {
  ioInstance?.to(`trip:${tripId}`).emit(event, data);
}

export function emitToAdmin(event: string, data: unknown) {
  ioInstance?.to('admin:ops').emit(event, data);
}
