import { v4 as uuidv4 } from 'uuid';
import prisma from '../../infra/db/prisma';
import { cacheHelpers } from '../../infra/redis/client';
import { AuditService } from '../audit/audit.service';
import { ActionType, EntityType, Role } from '@prisma/client';
import { AppError } from '../../middlewares/errorHandler';
import { CreateInviteInput, UpdateRoleInput } from './members.validation';

const auditService = new AuditService();

export class MembersService {
  // Create invite
  async createInvite(
    groupId: string,
    userId: string,
    tenantId: string,
    data: CreateInviteInput
  ) {
    const token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + data.expiresInHours);

    const invite = await prisma.invite.create({
      data: {
        groupId,
        token,
        createdBy: userId,
        expiresAt,
      },
      include: {
        group: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return invite;
  }

  // Accept invite
  async acceptInvite(token: string, userId: string, tenantId: string) {
    const invite = await prisma.invite.findUnique({
      where: { token },
      include: { group: true },
    });

    if (!invite) {
      throw new AppError('Invalid invite', 404);
    }

    if (invite.usedAt) {
      throw new AppError('Invite already used', 400);
    }

    if (invite.expiresAt < new Date()) {
      throw new AppError('Invite expired', 400);
    }

    // Check if user is banned
    const ban = await prisma.ban.findUnique({
      where: {
        groupId_userId: {
          groupId: invite.groupId,
          userId,
        },
      },
    });

    if (ban) {
      throw new AppError('You are banned from this group', 403);
    }

    // Check if already a member
    const existingMember = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: {
          groupId: invite.groupId,
          userId,
        },
      },
    });

    if (existingMember) {
      throw new AppError('Already a member of this group', 400);
    }

    // Add member and mark invite as used
    const [member] = await prisma.$transaction([
      prisma.groupMember.create({
        data: {
          groupId: invite.groupId,
          userId,
          role: Role.MEMBER,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          group: true,
        },
      }),
      prisma.invite.update({
        where: { id: invite.id },
        data: {
          usedAt: new Date(),
          usedBy: userId,
        },
      }),
    ]);

    // Invalidate cache
    await cacheHelpers.invalidateAllGroupCaches(invite.groupId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.MEMBER_ADDED,
      entityType: EntityType.MEMBER,
      entityId: member.id,
      metadata: { groupId: invite.groupId, groupName: invite.group.name },
    });

    return member;
  }

  // Get group members
  async getGroupMembers(groupId: string) {
    const members = await prisma.groupMember.findMany({
      where: { groupId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        joinedAt: 'asc',
      },
    });

    return members;
  }

  // Update member role
  async updateMemberRole(
    groupId: string,
    targetUserId: string,
    actorUserId: string,
    tenantId: string,
    data: UpdateRoleInput
  ) {
    const member = await prisma.groupMember.update({
      where: {
        groupId_userId: {
          groupId,
          userId: targetUserId,
        },
      },
      data: {
        role: data.role as Role,
      },
    });

    // Invalidate cache
    await cacheHelpers.invalidateUserRole(groupId, targetUserId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId,
      actionType: ActionType.ROLE_CHANGED,
      entityType: EntityType.MEMBER,
      entityId: member.id,
      metadata: { targetUserId, newRole: data.role },
    });

    return member;
  }

  // Remove member
  async removeMember(
    groupId: string,
    targetUserId: string,
    actorUserId: string,
    tenantId: string
  ) {
    // Cannot remove owner
    const targetMember = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: {
          groupId,
          userId: targetUserId,
        },
      },
    });

    if (targetMember?.role === Role.OWNER) {
      throw new AppError('Cannot remove group owner', 400);
    }

    await prisma.groupMember.delete({
      where: {
        groupId_userId: {
          groupId,
          userId: targetUserId,
        },
      },
    });

    // Invalidate cache
    await cacheHelpers.invalidateAllGroupCaches(groupId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId,
      actionType: ActionType.MEMBER_REMOVED,
      entityType: EntityType.MEMBER,
      entityId: targetUserId,
      metadata: { groupId, targetUserId },
    });
  }
}
