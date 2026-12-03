import app from './app.js';
import { env } from './config/env.js';
import { logger } from './core/logger.js';
import { startJobs } from './jobs/index.js';

app.listen(env.PORT, () => {
  logger.info(`API LaTchopLaLa demarree sur le port ${env.PORT}`);
  startJobs();
});
