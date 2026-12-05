// Module "deliveries" - proprietaire : B
// Chemins complets sous /api/v1. F-43 a F-46.
// Authentification + autorisation : middlewares core. Garde PAR ROUTE (pas de router.use global).
// F-43 : assignCourier (service) n'expose pas de route ici (demande F-43 = fonction de service).
import { Router } from 'express';
import { authenticate } from '../../core/middlewares/authenticate.js';
import { authorize } from '../../core/middlewares/authorize.js';
import { validate } from '../../core/middlewares/validate.js';
import { ROLES } from '../../core/constants/roles.js';
import * as controller from './controller.js';
import { deliveryIdParamsSchema, updateStatusSchema, validateDeliverySchema } from './schemas.js';

const router = Router();

// F-45 : mise a jour du statut par le livreur assigne (role COURIER).
router.patch(
  '/deliveries/:id/statut',
  authenticate,
  authorize(ROLES.COURIER),
  validate({ params: deliveryIdParamsSchema, body: updateStatusSchema }),
  controller.updateStatus,
);

// F-45 : validation de la livraison par code a 4 chiffres (role COURIER).
router.post(
  '/deliveries/:id/valider',
  authenticate,
  authorize(ROLES.COURIER),
  validate({ params: deliveryIdParamsSchema, body: validateDeliverySchema }),
  controller.validateDelivery,
);

// F-46 : suivi. Client (proprietaire) / livreur assigne / admin (controle dans le service).
router.get(
  '/deliveries/:id/suivi',
  authenticate,
  validate({ params: deliveryIdParamsSchema }),
  controller.getTracking,
);

export default router;
