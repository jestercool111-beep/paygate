import Fastify from 'fastify';
import { PrismaClient } from '@prisma/client';
import { Update } from 'telegraf/types';
import { createBot } from './bot';
import { config } from './config';
import { NotificationService } from './services/notification.service';
import { ReferralService } from './services/referral.service';
import {
  handleTransactionWebhook,
  TransactionWebhookPayload,
} from './services/transaction.service';

type PollingCapableBot = {
  startPolling: (allowedUpdates?: unknown[]) => Promise<void>;
  botInfo?: unknown;
};

async function bootstrap() {
  const db = new PrismaClient();
  const bot = createBot(config.telegram.botToken, db);
  const app = Fastify({ logger: true });
  const notificationService = new NotificationService(bot);
  const referralService = new ReferralService(db);

  app.get('/health', async () => ({ ok: true }));

  app.post('/webhook', async (request, reply) => {
    const secret = request.headers['x-telegram-bot-api-secret-token'];
    if (config.telegram.webhookSecret && secret !== config.telegram.webhookSecret) {
      return reply.code(401).send({ error: 'Invalid webhook secret' });
    }

    await bot.handleUpdate(request.body as Update);
    return reply.code(200).send({ ok: true });
  });

  app.post('/webhooks/card-issuer', async (request, reply) => {
    const signatureHeaderName = config.cardIssuer.webhookSignatureHeader.toLowerCase();
    const providedSignature = request.headers[signatureHeaderName];

    if (
      config.cardIssuer.webhookSecret &&
      providedSignature !== config.cardIssuer.webhookSecret
    ) {
      return reply.code(401).send({ error: 'Invalid card issuer signature' });
    }

    const result = await handleTransactionWebhook(
      db,
      notificationService,
      referralService,
      request.body as TransactionWebhookPayload,
    );

    return reply.code(200).send({
      ok: true,
      ...result,
    });
  });

  const address = await app.listen({
    host: config.app.host,
    port: config.app.port,
  });

  try {
    if (config.telegram.webhookUrl) {
      app.log.info({
        mode: 'webhook',
        httpAddress: address,
        webhookUrl: config.telegram.webhookUrl,
        webhookSecretConfigured: Boolean(config.telegram.webhookSecret),
      }, 'Initializing Telegram bot in webhook mode');

      await bot.telegram.setWebhook(config.telegram.webhookUrl, {
        secret_token: config.telegram.webhookSecret,
      });

      app.log.info({
        mode: 'webhook',
        httpAddress: address,
        webhookUrl: config.telegram.webhookUrl,
        webhookSecretConfigured: Boolean(config.telegram.webhookSecret),
      }, 'Telegram bot startup complete');
    } else {
      app.log.warn({
        mode: 'polling',
        httpAddress: address,
        webhookUrlConfigured: false,
        webhookSecretConfigured: Boolean(config.telegram.webhookSecret),
      }, 'Initializing Telegram bot in long polling mode because TELEGRAM_WEBHOOK_URL is empty');

      app.log.info({
        mode: 'polling',
      }, 'Polling init step 1/4: checking Telegram API connectivity with getMe');

      const botInfo = await bot.telegram.getMe();
      const pollingBot = bot as unknown as PollingCapableBot;
      pollingBot.botInfo = botInfo;

      app.log.info({
        mode: 'polling',
        botUsername: botInfo.username,
        botId: botInfo.id,
      }, 'Polling init step 2/4: Telegram API connectivity confirmed');

      app.log.info({
        mode: 'polling',
      }, 'Polling init step 3/4: checking existing webhook status');

      const webhookInfo = await bot.telegram.getWebhookInfo();

      if (webhookInfo.url) {
        app.log.warn({
          mode: 'polling',
          webhookUrl: webhookInfo.url,
        }, 'Existing Telegram webhook detected; deleting it before starting polling');

        await bot.telegram.deleteWebhook({ drop_pending_updates: false });
      }

      void pollingBot.startPolling([]).catch((error: unknown) => {
        app.log.error({
          error,
          mode: 'polling',
          httpAddress: address,
        }, 'Polling runtime failed after startPolling');
      });

      app.log.info({
        mode: 'polling',
      }, 'Polling init step 4/4: startPolling started');

      app.log.warn({
        mode: 'polling',
        httpAddress: address,
        webhookUrlConfigured: false,
        webhookSecretConfigured: Boolean(config.telegram.webhookSecret),
      }, 'Telegram bot startup complete; using long polling because TELEGRAM_WEBHOOK_URL is empty');
    }
  } catch (error) {
    app.log.error({
      error,
      mode: config.telegram.webhookUrl ? 'webhook' : 'polling',
      httpAddress: address,
      webhookUrlConfigured: Boolean(config.telegram.webhookUrl),
    }, 'Telegram bot startup failed while contacting the Telegram API');
    throw error;
  }

  const shutdown = async () => {
    try {
      bot.stop();
      await app.close();
      await db.$disconnect();
    } finally {
      process.exit(0);
    }
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
