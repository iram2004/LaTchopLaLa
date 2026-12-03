// Module "restaurants" - proprietaire : A
// Declarer ici les chemins complets (ex. router.get('/restaurants/...', ...)), voir docs/openapi/paths/.
import { Router } from 'express';
import { authenticate } from '../../core/middlewares/authenticate.js';
import { authorize } from '../../core/middlewares/authorize.js';
import { validate } from '../../core/middlewares/validate.js';
import {
  createRestaurant,
  getOwnedRestaurant,
  listOwnedRestaurants,
  listRestaurants,
  updateOwnedRestaurant,
} from './controller.js';
import {
  createRestaurantSchema,
  restaurantIdParamsSchema,
  restaurantListQuerySchema,
  updateRestaurantSchema,
} from './schemas.js';

const router = Router();

router.get('/restaurants', validate({ query: restaurantListQuerySchema }), listRestaurants);
router.get('/restaurants/mine', authenticate, authorize('RESTAURATEUR'), listOwnedRestaurants);
router.post(
  '/restaurants',
  authenticate,
  authorize('RESTAURATEUR'),
  validate({ body: createRestaurantSchema }),
  createRestaurant,
);
router.get(
  '/restaurants/:id',
  authenticate,
  authorize('RESTAURATEUR'),
  validate({ params: restaurantIdParamsSchema }),
  getOwnedRestaurant,
);
router.patch(
  '/restaurants/:id',
  authenticate,
  authorize('RESTAURATEUR'),
  validate({ params: restaurantIdParamsSchema, body: updateRestaurantSchema }),
  updateOwnedRestaurant,
);

export default router;
