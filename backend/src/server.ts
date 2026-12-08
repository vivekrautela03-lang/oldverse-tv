import { buildApp } from './app.js';
import { env } from './config/env.js';

async function main() {
  const app = buildApp();

  try {
    const address = await app.listen({
      port: env.PORT,
      host: env.HOST
    });

    console.log(`\n======================================================`);
    console.log(`  TheOldverse OTT Auth Service is running!`);
    console.log(`  URL: ${address}`);
    console.log(`  Health: ${address}/health`);
    console.log(`  Auth Base: ${address}/api/v1/auth`);
    console.log(`  Environment: ${env.NODE_ENV}`);
    console.log(`======================================================\n`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
