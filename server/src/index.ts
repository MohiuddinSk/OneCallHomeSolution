import { app } from './app.js';
import { env } from './config/env.js';
import { database } from './db/pool.js';

app.listen(env.PORT, '0.0.0.0', () => {
  console.info(`Server listening on port ${env.PORT}`);
});

process.on('SIGTERM', () => { void database.end(); });
