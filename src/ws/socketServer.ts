import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { Server as HTTPServer } from 'http';
import { MessagesService } from '../modules/messages/messages.service';
import { permissions } from '../utils/permissions';
import { AuthPayload } from '../middlewares/auth';

const messagesService = new MessagesService();

interface AuthenticatedSocket extends Socket {
  user?: AuthPayload;
}

export const initializeWebSocket = (httpServer: HTTPServer) => {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

  // Authentication middleware
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('Authentication error'));
      }

      const secret = process.env.JWT_SECRET;
      if (!secret) {
        return next(new Error('Server configuration error'));
      }

      const decoded = jwt.verify(token, secret) as AuthPayload;
      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User connected: ${socket.user?.userId}`);

    // Join group room
    socket.on('join-group', async (groupId: string) => {
      try {
        if (!socket.user) return;

        // Check if user is a member
        await permissions.requireMember(groupId, socket.user.userId);

        socket.join(`group:${groupId}`);
        console.log(`User ${socket.user.userId} joined group ${groupId}`);
      } catch (error) {
        socket.emit('error', { message: 'Cannot join group' });
      }
    });

    // Leave group room
    socket.on('leave-group', (groupId: string) => {
      socket.leave(`group:${groupId}`);
      console.log(`User ${socket.user?.userId} left group ${groupId}`);
    });

    // Send message
    socket.on('send-message', async (data: {
      groupId: string;
      content: string;
    }) => {
      console.log(`📨 Received message from ${socket.user?.userId}:`, data);
      try {
        if (!socket.user) return;

        // Check permissions
        await permissions.requireMember(data.groupId, socket.user.userId);

        // Save message
        const message = await messagesService.sendMessage(
          data.groupId,
          socket.user.userId,
          socket.user.tenantId,
          { content: data.content, type: 'TEXT' }
        );

        console.log(`✅ Message saved, broadcasting to group:${data.groupId}`);
        // Broadcast to group
        io.to(`group:${data.groupId}`).emit('new-message', message);
      } catch (error: any) {
        console.error('❌ Error sending message:', error);
        socket.emit('error', { message: error.message || 'Failed to send message' });
      }
    });

    // Add reaction
    socket.on('add-reaction', async (data: {
      messageId: string;
      groupId: string;
      emoji: string;
    }) => {
      try {
        if (!socket.user) return;

        const message = await messagesService.addReaction(
          data.messageId,
          socket.user.userId,
          data.emoji
        );

        // Broadcast to group
        io.to(`group:${data.groupId}`).emit('reaction-added', {
          messageId: data.messageId,
          emoji: data.emoji,
          userId: socket.user.userId,
          reactions: message.reactions,
        });
      } catch (error: any) {
        socket.emit('error', { message: error.message || 'Failed to add reaction' });
      }
    });

    // Remove reaction
    socket.on('remove-reaction', async (data: {
      messageId: string;
      groupId: string;
      emoji: string;
    }) => {
      try {
        if (!socket.user) return;

        const message = await messagesService.removeReaction(
          data.messageId,
          socket.user.userId,
          data.emoji
        );

        // Broadcast to group
        io.to(`group:${data.groupId}`).emit('reaction-removed', {
          messageId: data.messageId,
          emoji: data.emoji,
          userId: socket.user.userId,
          reactions: message.reactions,
        });
      } catch (error: any) {
        socket.emit('error', { message: error.message || 'Failed to remove reaction' });
      }
    });

    // Typing indicator
    socket.on('typing', (data: { groupId: string; isTyping: boolean }) => {
      if (!socket.user) return;

      socket.to(`group:${data.groupId}`).emit('user-typing', {
        userId: socket.user.userId,
        isTyping: data.isTyping,
      });
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user?.userId}`);
    });
  });

  return io;
};
