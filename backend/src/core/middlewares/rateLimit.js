import rateLimit from 'express-rate-limit';

// A appliquer sur login, inscription et creation de commande (cahier des charges 3.7).
export const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { code: 'TOO_MANY_REQUESTS', message: 'Trop de requetes, reessayez plus tard' },
});
