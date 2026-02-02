import { Router } from 'express';
import { MessagesController } from './messages.controller';
import { authMiddleware } from '../../middlewares/auth';

const router = Router();
const messagesController = new MessagesController();

// All routes require authentication
router.use(authMiddleware);

// Message routes
router.get('/groups/:groupId/messages', (req, res, next) =>
  messagesController.getMessages(req, res, next)
);
router.patch('/:messageId', (req, res, next) =>
  messagesController.editMessage(req, res, next)
);
router.delete('/:messageId', (req, res, next) =>
  messagesController.deleteMessage(req, res, next)
);

// Reaction routes
router.post('/:messageId/reactions', (req, res, next) =>
  messagesController.addReaction(req, res, next)
);
router.delete('/:messageId/reactions/:emoji', (req, res, next) =>
  messagesController.removeReaction(req, res, next)
);

// Pin routes
router.post('/groups/:groupId/pin/:messageId', (req, res, next) =>
  messagesController.pinMessage(req, res, next)
);
router.delete('/groups/:groupId/pin', (req, res, next) =>
  messagesController.unpinMessage(req, res, next)
);

export default router;
