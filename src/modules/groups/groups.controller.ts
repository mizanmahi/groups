import { Request, Response, NextFunction } from 'express';
import { GroupsService } from './groups.service';
import { createGroupSchema, updateGroupSchema } from './groups.validation';
import { AuthRequest } from '../../middlewares/auth';
import { permissions } from '../../utils/permissions';

const groupsService = new GroupsService();

export class GroupsController {
 
  // POST /api/groups
  async createGroup(req: AuthRequest, res: Response, next: NextFunction) {
    console.log('createGroup called');
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const data = createGroupSchema.parse(req.body);
      const group = await groupsService.createGroup(
        req.user.userId,
        req.user.tenantId,
        data
      );

      res.status(201).json({
        message: 'Group created successfully',
        data: group,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /api/groups
  async getUserGroups(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const groups = await groupsService.getUserGroups(req.user.userId);

      res.json({
        data: groups,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /api/groups/:groupId
  async getGroup(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId } = req.params;

      // Check permissions
      await permissions.requireMember(groupId, req.user.userId);

      const group = await groupsService.getGroupById(groupId, req.user.userId);

      res.json({
        data: group,
      });
    } catch (error) {
      next(error);
    }
  }

  // PATCH /api/groups/:groupId
  async updateGroup(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      const data = updateGroupSchema.parse(req.body);
      const group = await groupsService.updateGroup(
        groupId,
        req.user.userId,
        req.user.tenantId,
        data
      );

      res.json({
        message: 'Group updated successfully',
        data: group,
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/groups/:groupId
  async deleteGroup(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId } = req.params;

      // Check permissions (owner only)
      await permissions.requireOwner(groupId, req.user.userId);

      await groupsService.deleteGroup(groupId, req.user.userId, req.user.tenantId);

      res.json({
        message: 'Group deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
