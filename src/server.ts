import closeWithGrace from 'close-with-grace';
import { buildApp } from './app.js';
import { config } from './config/env.js';

const app = await buildApp();

closeWithGrace({ delay: 10_000 }, async ({ err }) => {
  if (err) {
    app.log.error({ err }, 'Shutting down due to error');
  }
  await app.close();
});

try {
  await app.listen({ host: config.host, port: config.port });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
