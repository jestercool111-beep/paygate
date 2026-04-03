import Fastify from 'fastify';
import { PrismaClient } from '@prisma/client';
import { Update } from 'telegraf/types';
import { createBot } from './bot';
import { config } from './config';

async function bootstrap() {
  const db = new PrismaClient();
  const bot = createBot(config.telegram.botToken, db);
  const app = Fastify({ logger: true });

  app.get('/health', async () => ({ ok: true }));

  app.post('/webhook', async (request, reply) => {
    const secret = request.headers['x-telegram-bot-api-secret-token'];
    if (config.telegram.webhookSecret && secret !== config.telegram.webhookSecret) {
      return reply.code(401).send({ error: 'Invalid webhook secret' });
    }

    await bot.handleUpdate(request.body as Update);
    return reply.code(200).send({ ok: true });
  });

  await app.listen({
    host: config.app.host,
    port: config.app.port,
  });

  if (config.telegram.webhookUrl) {
    await bot.telegram.setWebhook(config.telegram.webhookUrl, {
      secret_token: config.telegram.webhookSecret,
    });
  } else {
    app.log.warn('TELEGRAM_WEBHOOK_URL is not configured; webhook registration skipped.');
  }
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
