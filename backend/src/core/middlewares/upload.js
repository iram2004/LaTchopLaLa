import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../../config/env.js';
import { badRequest } from '../errors.js';

// Liste blanche JPEG/PNG, 2 Mo max, renommage aleatoire (F-14).
const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png' };

export const uploadImage = multer({
  storage: multer.diskStorage({
    destination: path.resolve(env.UPLOAD_DIR),
    filename: (_req, file, cb) =>
      cb(null, `${crypto.randomUUID()}${ALLOWED[file.mimetype] ?? ''}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    ALLOWED[file.mimetype]
      ? cb(null, true)
      : cb(badRequest('Format non conforme : JPEG ou PNG uniquement, 2 Mo maximum')),
});
