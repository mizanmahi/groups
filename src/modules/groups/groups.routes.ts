import { Router } from 'express';
import { GroupsController } from './groups.controller';
import { authMiddleware } from '../../middlewares/auth';

const router = Router();
const groupsController = new GroupsController();

// All routes require authentication
router.use(authMiddleware);

router.post('/', (req, res, next) => groupsController.createGroup(req, res, next));
router.get('/', (req, res, next) => groupsController.getUserGroups(req, res, next));
router.get('/:groupId', (req, res, next) => groupsController.getGroup(req, res, next));
router.patch('/:groupId', (req, res, next) => groupsController.updateGroup(req, res, next));
router.delete('/:groupId', (req, res, next) => groupsController.deleteGroup(req, res, next));

export default router;
