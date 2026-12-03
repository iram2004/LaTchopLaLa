import { forbidden, unauthorized } from '../errors.js';

// Usage : router.post('/x', authenticate, authorize('RESTAURATEUR', 'ADMIN'), handler)
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    return next();
  };
