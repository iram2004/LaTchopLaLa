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
