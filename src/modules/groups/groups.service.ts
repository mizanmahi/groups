import prisma from '../../infra/db/prisma';
import { cacheHelpers } from '../../infra/redis/client';
import { AuditService } from '../audit/audit.service';
import { ActionType, EntityType, Role } from '@prisma/client';
import { AppError } from '../../middlewares/errorHandler';
import { CreateGroupInput, UpdateGroupInput } from './groups.validation';

const auditService = new AuditService();

export class GroupsService {
  // Create a new group
  async createGroup(userId: string, tenantId: string, data: CreateGroupInput) {
    const group = await prisma.group.create({
      data: {
        name: data.name,
        tenantId,
        members: {
          create: {
            userId,
            role: Role.OWNER,
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.GROUP_CREATED,
      entityType: EntityType.GROUP,
      entityId: group.id,
      metadata: { groupName: group.name },
    });

    return group;
  }

  // Get user's groups
  async getUserGroups(userId: string) {
    const memberships = await prisma.groupMember.findMany({
      where: { userId },
      include: {
        group: {
          include: {
            members: {
              select: {
                userId: true,
                role: true,
              },
            },
          },
        },
      },
      orderBy: {
        joinedAt: 'desc',
      },
    });

    return memberships.map((m) => ({
      ...m.group,
      userRole: m.role,
      memberCount: m.group.members.length,
    }));
  }

  // Get group by ID
  async getGroupById(groupId: string, userId: string) {
    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        pinnedMessage: true,
      },
    });

    if (!group) {
      throw new AppError('Group not found', 404);
    }

    // Get user's role
    const membership = group.members.find((m) => m.userId === userId);

    return {
      ...group,
      userRole: membership?.role || null,
    };
  }

  // Update group
  async updateGroup(
    groupId: string,
    userId: string,
    tenantId: string,
    data: UpdateGroupInput
  ) {
    const group = await prisma.group.update({
      where: { id: groupId },
      data: { name: data.name },
    });

    // Invalidate cache
    await cacheHelpers.invalidateAllGroupCaches(groupId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.GROUP_RENAMED,
      entityType: EntityType.GROUP,
      entityId: groupId,
      metadata: { oldName: group.name, newName: data.name },
    });

    return group;
  }

  // Delete group
  async deleteGroup(groupId: string, userId: string, tenantId: string) {
    await prisma.group.delete({
      where: { id: groupId },
    });

    // Invalidate cache
    await cacheHelpers.invalidateAllGroupCaches(groupId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.GROUP_DELETED,
      entityType: EntityType.GROUP,
      entityId: groupId,
    });
  }
}
