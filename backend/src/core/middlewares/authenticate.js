import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { unauthorized } from '../errors.js';

// Place req.user = { id, role } si le jeton d'acces est valide, sinon 401.
export function authenticate(req, _res, next) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(unauthorized());
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return next(unauthorized('Jeton invalide ou expire'));
  }
}
