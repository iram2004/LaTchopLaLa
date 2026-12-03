// Controleurs HTTP du module "restaurants" : lisent la requete, appellent le service, renvoient la reponse.
// Pas de logique metier ici.
import * as restaurantsService from './service.js';

export async function listRestaurants(req, res, next) {
  try {
    const result = await restaurantsService.listRestaurants(req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

const handle =
  (operation, status = 200) =>
  async (req, res, next) => {
    try {
      const result = await operation(req);
      return res.status(status).json(result);
    } catch (error) {
      return next(error);
    }
  };

export const listOwnedRestaurants = handle((req) =>
  restaurantsService.listOwnedRestaurants(req.user.id),
);

export const createRestaurant = handle(
  (req) => restaurantsService.createRestaurant(req.user.id, req.body),
  201,
);

export const getOwnedRestaurant = handle((req) =>
  restaurantsService.getOwnedRestaurant(req.user.id, req.params.id),
);

export const updateOwnedRestaurant = handle((req) =>
  restaurantsService.updateOwnedRestaurant(req.user.id, req.params.id, req.body),
);
