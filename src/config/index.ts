import 'dotenv/config';

function getRequired(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getOptional(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export const config = {
  app: {
    port: Number(process.env.PORT ?? 3000),
    host: process.env.HOST ?? '0.0.0.0',
  },
  telegram: {
    botToken: getRequired('TELEGRAM_BOT_TOKEN'),
    webhookUrl: getOptional('TELEGRAM_WEBHOOK_URL'),
    webhookSecret: getOptional('TELEGRAM_WEBHOOK_SECRET'),
  },
  cardIssuer: {
    provider: getOptional('CARD_ISSUER_PROVIDER') ?? 'mock',
    webhookSecret: getOptional('CARD_ISSUER_WEBHOOK_SECRET'),
    webhookSignatureHeader: getOptional('CARD_ISSUER_WEBHOOK_SIGNATURE_HEADER') ?? 'x-card-issuer-signature',
  },
  database: {
    url: getRequired('DATABASE_URL'),
  },
  business: {
    cardCreationFeeUsd: Number(process.env.CARD_CREATION_FEE_USD ?? 2),
    depositFeeRate: Number(process.env.DEPOSIT_FEE_RATE ?? 0.015),
    trc20RequiredConfirmations: Number(process.env.TRC20_REQUIRED_CONFIRMATIONS ?? 20),
    trc20MinDepositUsdt: Number(process.env.TRC20_MIN_DEPOSIT_USDT ?? 5),
  },
};
