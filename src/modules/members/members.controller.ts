import { Request, Response, NextFunction } from 'express';
import { MembersService } from './members.service';
import {
  createInviteSchema,
  acceptInviteSchema,
  updateRoleSchema,
} from './members.validation';
import { AuthRequest } from '../../middlewares/auth';
import { permissions } from '../../utils/permissions';

const membersService = new MembersService();

export class MembersController {
  // POST /api/groups/:groupId/invites
  async createInvite(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      const data = createInviteSchema.parse(req.body);
      const invite = await membersService.createInvite(
        groupId,
        req.user.userId,
        req.user.tenantId,
        data
      );

      res.status(201).json({
        message: 'Invite created successfully',
        data: invite,
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /api/invites/accept
  async acceptInvite(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const data = acceptInviteSchema.parse(req.body);
      const member = await membersService.acceptInvite(
        data.token,
        req.user.userId,
        req.user.tenantId
      );

      res.json({
        message: 'Invite accepted successfully',
        data: member,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /api/groups/:groupId/members
  async getMembers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId } = req.params;

      // Check permissions
      await permissions.requireMember(groupId, req.user.userId);

      const members = await membersService.getGroupMembers(groupId);

      res.json({
        data: members,
      });
    } catch (error) {
      next(error);
    }
  }

  // PATCH /api/groups/:groupId/members/:userId/role
  async updateRole(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId, userId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      const data = updateRoleSchema.parse(req.body);
      const member = await membersService.updateMemberRole(
        groupId,
        userId,
        req.user.userId,
        req.user.tenantId,
        data
      );

      res.json({
        message: 'Role updated successfully',
        data: member,
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/groups/:groupId/members/:userId
  async removeMember(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { groupId, userId } = req.params;

      // Check permissions (admin or owner)
      await permissions.requireAdmin(groupId, req.user.userId);

      await membersService.removeMember(
        groupId,
        userId,
        req.user.userId,
        req.user.tenantId
      );

      res.json({
        message: 'Member removed successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
