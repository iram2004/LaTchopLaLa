import { Router } from 'express';
import { authenticate } from '../../core/middlewares/authenticate.js';
import { validate } from '../../core/middlewares/validate.js';
import * as controller from './controller.js';
import { notificationIdParamsSchema } from './schemas.js';

const router = Router();

router.get('/notifications/stream', authenticate, controller.streamNotifications);

router.patch(
  '/notifications/:id/lire',
  authenticate,
  validate({ params: notificationIdParamsSchema }),
  controller.markAsRead,
);

export default router;
