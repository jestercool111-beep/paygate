import { PrismaClient } from '@prisma/client';
import { Telegraf } from 'telegraf';
import { AppContext } from '../bot/types';
import { config } from '../config';
import { DepositService } from '../services/deposit.service';
import { NotificationService } from '../services/notification.service';

const POLLING_INTERVAL_MS = 3000;

export async function startDepositMonitor(db: PrismaClient, bot?: Telegraf<AppContext>) {
  const depositService = new DepositService(
    db,
    undefined,
    new NotificationService(bot),
  );

  await depositService.tick();

  const timer = setInterval(async () => {
    try {
      await depositService.tick();
    } catch (error) {
      console.error('Deposit monitor error:', error);
    }
  }, POLLING_INTERVAL_MS);

  return timer;
}

async function main() {
  const db = new PrismaClient();
  const bot = new Telegraf<AppContext>(config.telegram.botToken);

  await startDepositMonitor(db, bot);
  console.log(`TRC20 deposit monitor started. Polling every ${POLLING_INTERVAL_MS}ms.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
