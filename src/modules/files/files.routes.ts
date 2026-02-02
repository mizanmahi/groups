import { Router } from 'express';
import { FilesController } from './files.controller';
import { authMiddleware } from '../../middlewares/auth';
import { upload } from './upload.middleware';

const router = Router();
const filesController = new FilesController();

// All routes require authentication
router.use(authMiddleware);

router.post('/groups/:groupId/files', upload.single('file'), (req, res, next) =>
  filesController.uploadFile(req, res, next)
);
router.get('/files/:messageId/download', (req, res, next) =>
  filesController.getFileUrl(req, res, next)
);
router.get('/files/:messageId/thumbnail', (req, res, next) =>
  filesController.getThumbnail(req, res, next)
);
router.delete('/files/:messageId', (req, res, next) =>
  filesController.deleteFile(req, res, next)
);

export default router;
