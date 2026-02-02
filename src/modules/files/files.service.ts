import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { storageHelpers } from '../../infra/storage/s3';
import { Message } from '../../infra/db/mongodb';
import { AuditService } from '../audit/audit.service';
import { ActionType, EntityType } from '@prisma/client';
import { AppError } from '../../middlewares/errorHandler';

const auditService = new AuditService();

export class FilesService {
  // Upload file
  async uploadFile(
    groupId: string,
    userId: string,
    tenantId: string,
    file: Express.Multer.File
  ) {
    const fileId = uuidv4();
    const extension = file.originalname.split('.').pop();
    const storageKey = `${groupId}/${fileId}.${extension}`;

    // Upload original file
    await storageHelpers.uploadFile(storageKey, file.buffer, {
      contentType: file.mimetype,
      size: file.size,
    });

    // Generate thumbnail for images
    let thumbnailKey: string | undefined;
    if (file.mimetype.startsWith('image/')) {
      try {
        const thumbnail = await sharp(file.buffer)
          .resize(300, 300, { fit: 'inside' })
          .jpeg({ quality: 80 })
          .toBuffer();

        thumbnailKey = `${groupId}/${fileId}_thumb.jpg`;
        await storageHelpers.uploadFile(thumbnailKey, thumbnail, {
          contentType: 'image/jpeg',
          size: thumbnail.length,
        });
      } catch (error) {
        console.error('Thumbnail generation failed:', error);
      }
    }

    // Create message with file metadata
    const message = await Message.create({
      groupId,
      senderId: userId,
      content: file.originalname,
      type: 'FILE',
      fileMetadata: {
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        storageKey,
        thumbnailKey,
      },
    });

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.FILE_UPLOADED,
      entityType: EntityType.FILE,
      entityId: message._id.toString(),
      metadata: {
        groupId,
        fileName: file.originalname,
        fileSize: file.size,
      },
    });

    return message.toObject();
  }

  // Get file download URL
  async getFileUrl(messageId: string) {
    const message = await Message.findById(messageId);

    if (!message || message.type !== 'FILE' || !message.fileMetadata) {
      throw new AppError('File not found', 404);
    }

    const url = await storageHelpers.getPresignedUrl(
      message.fileMetadata.storageKey as string,
      3600
    );

    return {
      url,
      fileName: message.fileMetadata.fileName,
      mimeType: message.fileMetadata.mimeType,
    };
  }

  // Get thumbnail URL
  async getThumbnailUrl(messageId: string) {
    const message = await Message.findById(messageId);

    if (
      !message ||
      message.type !== 'FILE' ||
      !message.fileMetadata?.thumbnailKey
    ) {
      throw new AppError('Thumbnail not found', 404);
    }

    const url = await storageHelpers.getPresignedUrl(
      message.fileMetadata.thumbnailKey,
      3600
    );

    return { url };
  }

  // Delete file
  async deleteFile(messageId: string, userId: string, tenantId: string) {
    const message = await Message.findById(messageId);

    if (!message || message.type !== 'FILE') {
      throw new AppError('File not found', 404);
    }

    if (message.senderId !== userId) {
      throw new AppError('You can only delete your own files', 403);
    }

    // Delete from storage
    if (message.fileMetadata) {
      await storageHelpers.deleteFile(message.fileMetadata.storageKey as string);
      if (message.fileMetadata.thumbnailKey) {
        await storageHelpers.deleteFile(message.fileMetadata.thumbnailKey);
      }
    }

    // Delete message
    await Message.findByIdAndDelete(messageId);

    // Audit log
    await auditService.log({
      tenantId,
      actorUserId: userId,
      actionType: ActionType.FILE_DELETED,
      entityType: EntityType.FILE,
      entityId: messageId,
      metadata: {
        groupId: message.groupId,
        fileName: message.fileMetadata?.fileName,
      },
    });
  }
}
