import { Request, Response, NextFunction } from 'express';
import { FilesService } from './files.service';
import { AuthRequest } from '../../middlewares/auth';
import { permissions } from '../../utils/permissions';

const filesService = new FilesService();

export class FilesController {
  // POST /api/groups/:groupId/files
  async uploadFile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      const { groupId } = req.params;

      // Check permissions
      await permissions.requireMember(groupId, req.user.userId);

      const message = await filesService.uploadFile(
        groupId,
        req.user.userId,
        req.user.tenantId,
        req.file
      );

      res.status(201).json({
        message: 'File uploaded successfully',
        data: message,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /api/files/:messageId/download
  async getFileUrl(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { messageId } = req.params;

      const fileData = await filesService.getFileUrl(messageId);

      res.json({
        data: fileData,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /api/files/:messageId/thumbnail
  async getThumbnail(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { messageId } = req.params;

      const thumbnail = await filesService.getThumbnailUrl(messageId);

      res.json({
        data: thumbnail,
      });
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/files/:messageId
  async deleteFile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }

      const { messageId } = req.params;

      await filesService.deleteFile(messageId, req.user.userId, req.user.tenantId);

      res.json({
        message: 'File deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
