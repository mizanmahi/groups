import { Router } from 'express';
import { MembersController } from './members.controller';
import { authMiddleware } from '../../middlewares/auth';

const router = Router();
const membersController = new MembersController();

// All routes require authentication
router.use(authMiddleware);

// Invite routes
router.post('/invites/accept', (req, res, next) =>
  membersController.acceptInvite(req, res, next)
);

// Group-specific member routes
router.post('/groups/:groupId/invites', (req, res, next) =>
  membersController.createInvite(req, res, next)
);
router.get('/groups/:groupId/members', (req, res, next) =>
  membersController.getMembers(req, res, next)
);
router.patch('/groups/:groupId/members/:userId/role', (req, res, next) =>
  membersController.updateRole(req, res, next)
);
router.delete('/groups/:groupId/members/:userId', (req, res, next) =>
  membersController.removeMember(req, res, next)
);

export default router;
