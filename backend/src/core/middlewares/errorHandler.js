import multer from 'multer';
import { AppError } from '../errors.js';
import { logger } from '../logger.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res
      .status(err.status)
      .json({ code: err.code, message: err.message, details: err.details });
  }
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ code: 'BAD_REQUEST', message: 'Fichier non conforme (2 Mo max)' });
  }
  logger.error({ err, path: req.path }, 'Erreur non geree');
  return res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur' });
}

export const notFoundHandler = (_req, res) =>
  res.status(404).json({ code: 'NOT_FOUND', message: 'Route introuvable' });
