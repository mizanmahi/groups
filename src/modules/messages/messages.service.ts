import { Message } from '../../infra/db/mongodb';
import prisma from '../../infra/db/prisma';
import { AuditService } from '../audit/audit.service';
import { ActionType, EntityType } from '@prisma/client';
import { AppError } from '../../middlewares/errorHandler';
import { SendMessageInput, EditMessageInput } from './messages.validation';

const auditService = new AuditService();

export class MessagesService {
  // Send message
  async sendMessage(
    groupId: string,
    userId: string,
    tenantId: string,
    data: SendMessageInput
  ) {
    const message = await Message.create({
      groupId,
      senderId: userId,
      content: data.content,
      type: data.type || 'TEXT',
    });

    return message.toObject();
  }

  // Get message history
  async getMessages(groupId: string, limit: number = 50, beforeId?: string) {
    const query: any = { groupId };

    if (beforeId) {
      const beforeMessage = await Message.findById(beforeId);
      if (beforeMessage) {
        query.createdAt = { $lt: beforeMessage.createdAt };
      }
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return messages.reverse();
  }

  // Edit message
  async editMessage(
    messageId: string,
    userId: string,
    tenantId: string,
    data: EditMessageInput
  ) {
    const message = await Message.findById(messageId);

    if (!message) {
      throw new AppError('Message not found', 404);
    }

    if (message.senderId !== userId) {
      throw new AppError('You can only edit your own messages', 403);
    }

    message.content = data.content;
    message.edited = true;
    message.updatedAt = new Date();
    await message.save();

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.MESSAGE_EDITED,
      entityType: EntityType.MESSAGE,
      entityId: messageId,
      metadata: { groupId: message.groupId },
    });

    return message.toObject();
  }

  // Delete message
  async deleteMessage(messageId: string, userId: string, tenantId: string, isAdmin: boolean) {
    const message = await Message.findById(messageId);

    if (!message) {
      throw new AppError('Message not found', 404);
    }

    // Only sender or admin can delete
    if (message.senderId !== userId && !isAdmin) {
      throw new AppError('Permission denied', 403);
    }

    await Message.findByIdAndDelete(messageId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.MESSAGE_DELETED,
      entityType: EntityType.MESSAGE,
      entityId: messageId,
      metadata: { groupId: message.groupId },
    });
  }

  // Add reaction
  async addReaction(messageId: string, userId: string, emoji: string) {
    const message = await Message.findById(messageId);

    if (!message) {
      throw new AppError('Message not found', 404);
    }

    const reactions = message.reactions || new Map();
    const userIds = reactions.get(emoji) || [];

    if (!userIds.includes(userId)) {
      userIds.push(userId);
      reactions.set(emoji, userIds);
      message.reactions = reactions;
      await message.save();
    }

    return message.toObject();
  }

  // Remove reaction
  async removeReaction(messageId: string, userId: string, emoji: string) {
    const message = await Message.findById(messageId);

    if (!message) {
      throw new AppError('Message not found', 404);
    }

    const reactions = message.reactions || new Map();
    const userIds = reactions.get(emoji) || [];
    const filtered = userIds.filter((id: string) => id !== userId);

    if (filtered.length === 0) {
      reactions.delete(emoji);
    } else {
      reactions.set(emoji, filtered);
    }

    message.reactions = reactions;
    await message.save();

    return message.toObject();
  }

  // Pin message
  async pinMessage(groupId: string, messageId: string, userId: string, tenantId: string) {
    // Check if message exists
    const message = await Message.findById(messageId);
    if (!message || message.groupId !== groupId) {
      throw new AppError('Message not found', 404);
    }

    // Upsert pinned message
    await prisma.pinnedMessage.upsert({
      where: { groupId },
      create: {
        groupId,
        messageId,
      },
      update: {
        messageId,
      },
    });

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.MESSAGE_PINNED,
      entityType: EntityType.MESSAGE,
      entityId: messageId,
      metadata: { groupId },
    });
  }

  // Unpin message
  async unpinMessage(groupId: string, userId: string, tenantId: string) {
    await prisma.pinnedMessage.deleteMany({
      where: { groupId },
    });

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.MESSAGE_UNPINNED,
      entityType: EntityType.MESSAGE,
      entityId: groupId,
      metadata: { groupId },
    });
  }
}
