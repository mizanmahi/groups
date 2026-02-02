import { Request, Response, NextFunction } from 'express';
import { MessagesService } from './messages.service';
import { editMessageSchema, addReactionSchema } from './messages.validation';
import { AuthRequest } from '../../middlewares/auth';
import { permissions } from '../../utils/permissions';

const messagesService = new MessagesService();

export class MessagesController {
  // GET /api/groups/:groupId/messages
  async getMessages(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId } = req.params;
      const { limit, beforeId } = req.query;

      // Check permissions
      await permissions.requireMember(groupId, req.user.userId);

      const messages = await messagesService.getMessages(
        groupId,
        limit ? parseInt(limit as string) : 50,
        beforeId as string
      );

      res.json({
        data: messages,
      });
    } catch (error) {
      next(error);
    }
  }

  // PATCH /api/messages/:messageId
  async editMessage(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { messageId } = req.params;
      const data = editMessageSchema.parse(req.body);

      const message = await messagesService.editMessage(
        messageId,
        req.user.userId,
        req.user.tenantId,
        data
      );

      res.json({
        message: 'Message edited successfully',
        data: message,
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/messages/:messageId
  async deleteMessage(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { messageId } = req.params;
      const { groupId } = req.query;

      // Check if user is admin
      const isAdmin = await permissions.isAdminOrOwner(
        groupId as string,
        req.user.userId
      );

      await messagesService.deleteMessage(
        messageId,
        req.user.userId,
        req.user.tenantId,
        isAdmin
      );

      res.json({
        message: 'Message deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /api/messages/:messageId/reactions
  async addReaction(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { messageId } = req.params;
      const data = addReactionSchema.parse(req.body);

      const message = await messagesService.addReaction(
        messageId,
        req.user.userId,
        data.emoji
      );

      res.json({
        data: message,
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/messages/:messageId/reactions/:emoji
  async removeReaction(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { messageId, emoji } = req.params;

      const message = await messagesService.removeReaction(
        messageId,
        req.user.userId,
        emoji
      );

      res.json({
        data: message,
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /api/groups/:groupId/pin/:messageId
  async pinMessage(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId, messageId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      await messagesService.pinMessage(
        groupId,
        messageId,
        req.user.userId,
        req.user.tenantId
      );

      res.json({
        message: 'Message pinned successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/groups/:groupId/pin
  async unpinMessage(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      await messagesService.unpinMessage(
        groupId,
        req.user.userId,
        req.user.tenantId
      );

      res.json({
        message: 'Message unpinned successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
