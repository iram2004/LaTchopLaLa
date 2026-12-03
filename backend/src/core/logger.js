import pino from 'pino';
import { env } from '../config/env.js';

// Ne jamais loguer de donnees sensibles (mots de passe, jetons, donnees de paiement).
export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : 'info',
  redact: ['req.headers.authorization', 'password', 'passwordHash', 'token'],
});
