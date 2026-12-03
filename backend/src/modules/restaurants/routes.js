// Module "restaurants" - proprietaire : A
// Declarer ici les chemins complets (ex. router.get('/restaurants/...', ...)), voir docs/openapi/paths/.
import { Router } from 'express';
import { validate } from '../../core/middlewares/validate.js';
import { listRestaurants } from './controller.js';
import { restaurantListQuerySchema } from './schemas.js';

const router = Router();

router.get('/restaurants', validate({ query: restaurantListQuerySchema }), listRestaurants);

export default router;
