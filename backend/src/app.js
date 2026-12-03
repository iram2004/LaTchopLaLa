// FIGE apres le jour 1 matin. Ne pas y ajouter de routes : creez un module dans src/modules/.
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './core/middlewares/errorHandler.js';
import { apiRouter } from './modules/index.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(
  express.json({
    // Le corps brut est conserve pour verifier la signature HMAC du webhook de paiement.
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/v1', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
