// Controleurs HTTP du module "auth" : lisent la requete, appellent le service, renvoient la reponse.
// Pas de logique metier ici.
import * as authService from './service.js';

export async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const result = await authService.refresh(req.body.refreshToken);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res, next) {
  try {
    await authService.logout(req.body.refreshToken);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
