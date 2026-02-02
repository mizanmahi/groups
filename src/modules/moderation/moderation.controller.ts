import { Request, Response, NextFunction } from 'express';
import { ModerationService } from './moderation.service';
import { banUserSchema } from './moderation.validation';
import { AuthRequest } from '../../middlewares/auth';
import { permissions } from '../../utils/permissions';

const moderationService = new ModerationService();

export class ModerationController {
  // POST /api/groups/:groupId/bans/:userId
  async banUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId, userId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      const data = banUserSchema.parse(req.body);
      const ban = await moderationService.banUser(
        groupId,
        userId,
        req.user.userId,
        req.user.tenantId,
        data
      );

      res.status(201).json({
        message: 'User banned successfully',
        data: ban,
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/groups/:groupId/bans/:userId
  async unbanUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId, userId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      await moderationService.unbanUser(
        groupId,
        userId,
        req.user.userId,
        req.user.tenantId
      );

      res.json({
        message: 'User unbanned successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /api/groups/:groupId/bans
  async getBannedUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      const bans = await moderationService.getBannedUsers(groupId);

      res.json({
        data: bans,
      });
    } catch (error) {
      next(error);
    }
  }
}
