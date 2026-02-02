import { Router } from 'express';
import { ModerationController } from './moderation.controller';
import { authMiddleware } from '../../middlewares/auth';

const router = Router();
const moderationController = new ModerationController();

// All routes require authentication
router.use(authMiddleware);

router.post('/groups/:groupId/bans/:userId', (req, res, next) =>
  moderationController.banUser(req, res, next)
);
router.delete('/groups/:groupId/bans/:userId', (req, res, next) =>
  moderationController.unbanUser(req, res, next)
);
router.get('/groups/:groupId/bans', (req, res, next) =>
  moderationController.getBannedUsers(req, res, next)
);

export default router;
