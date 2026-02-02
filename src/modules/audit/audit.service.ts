import prisma from '../../infra/db/prisma';
import { ActionType, EntityType } from '@prisma/client';

export class AuditService {
  async log(params: {
    tenantId: string;
    actorUserId: string;
    actionType: ActionType;
    entityType: EntityType;
    entityId: string;
    metadata?: any;
  }) {
    await prisma.auditLog.create({
      data: {
        tenantId: params.tenantId,
        actorUserId: params.actorUserId,
        actionType: params.actionType,
        entityType: params.entityType,
        entityId: params.entityId,
        metadata: params.metadata || {},
      },
    });
  }

  async getGroupAuditLogs(groupId: string, limit: number = 50) {
    return await prisma.auditLog.findMany({
      where: {
        entityType: EntityType.GROUP,
        entityId: groupId,
      },
      include: {
        actor: {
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
      take: limit,
    });
  }
}
