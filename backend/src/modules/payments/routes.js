import { Router } from 'express';
import { authenticate } from '../../core/middlewares/authenticate.js';
import { validate } from '../../core/middlewares/validate.js';
import * as controller from './controller.js';
import { initiatePaymentSchema, orderIdParamsSchema } from './schemas.js';

const router = Router();

router.post(
  '/payments/initier',
  authenticate,
  validate({ body: initiatePaymentSchema }),
  controller.initiatePayment,
);

router.post(
  '/orders/:orderId/payment',
  authenticate,
  validate({ params: orderIdParamsSchema }),
  controller.initiatePayment,
);

router.post('/payments/webhook', controller.webhook);

export default router;
