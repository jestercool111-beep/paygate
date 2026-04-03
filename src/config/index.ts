import 'dotenv/config';

function getRequired(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  app: {
    port: Number(process.env.PORT ?? 3000),
    host: process.env.HOST ?? '0.0.0.0',
  },
  telegram: {
    botToken: getRequired('TELEGRAM_BOT_TOKEN'),
    webhookUrl: process.env.TELEGRAM_WEBHOOK_URL,
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET,
  },
  cardIssuer: {
    provider: process.env.CARD_ISSUER_PROVIDER ?? 'mock',
  },
  database: {
    url: getRequired('DATABASE_URL'),
  },
  business: {
    cardCreationFeeUsd: Number(process.env.CARD_CREATION_FEE_USD ?? 2),
  },
};
