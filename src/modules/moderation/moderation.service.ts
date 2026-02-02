import prisma from '../../infra/db/prisma';
import { cacheHelpers } from '../../infra/redis/client';
import { AuditService } from '../audit/audit.service';
import { ActionType, EntityType } from '@prisma/client';
import { AppError } from '../../middlewares/errorHandler';
import { BanUserInput } from './moderation.validation';

const auditService = new AuditService();

export class ModerationService {
  // Ban user
  async banUser(
    groupId: string,
    targetUserId: string,
    actorUserId: string,
    tenantId: string,
    data: BanUserInput
  ) {
    // Calculate ban expiry
    let bannedUntil: Date | null = null;
    if (data.bannedUntilHours) {
      bannedUntil = new Date();
      bannedUntil.setHours(bannedUntil.getHours() + data.bannedUntilHours);
    }

    // Create ban and remove from group in transaction
    const [ban] = await prisma.$transaction([
      prisma.ban.upsert({
        where: {
          groupId_userId: {
            groupId,
            userId: targetUserId,
          },
        },
        create: {
          groupId,
          userId: targetUserId,
          bannedUntil,
          reason: data.reason,
        },
        update: {
          bannedUntil,
          reason: data.reason,
        },
      }),
      prisma.groupMember.deleteMany({
        where: {
          groupId,
          userId: targetUserId,
        },
      }),
    ]);

    // Invalidate all caches for this user and group
    await cacheHelpers.invalidateAllGroupCaches(groupId);
    await cacheHelpers.cacheUserBan(groupId, targetUserId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId,
      actionType: ActionType.USER_BANNED,
      entityType: EntityType.BAN,
      entityId: ban.id,
      metadata: {
        groupId,
        targetUserId,
        reason: data.reason,
        bannedUntil: bannedUntil?.toISOString(),
      },
    });

    return ban;
  }

  // Unban user
  async unbanUser(
    groupId: string,
    targetUserId: string,
    actorUserId: string,
    tenantId: string
  ) {
    const ban = await prisma.ban.findUnique({
      where: {
        groupId_userId: {
          groupId,
          userId: targetUserId,
        },
      },
    });

    if (!ban) {
      throw new AppError('User is not banned', 404);
    }

    await prisma.ban.delete({
      where: { id: ban.id },
    });

    // Invalidate cache
    await cacheHelpers.invalidateUserBan(groupId, targetUserId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId,
      actionType: ActionType.USER_UNBANNED,
      entityType: EntityType.BAN,
      entityId: ban.id,
      metadata: {
        groupId,
        targetUserId,
      },
    });
  }

  // Get banned users
  async getBannedUsers(groupId: string) {
    const bans = await prisma.ban.findMany({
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
        createdAt: 'desc',
      },
    });

    return bans;
  }
}
