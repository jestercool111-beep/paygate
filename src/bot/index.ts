import { PrismaClient } from '@prisma/client';
import { Agent as HttpsAgent } from 'node:https';
import { Telegraf, Scenes, session } from 'telegraf';
import { authMiddleware } from './middlewares/auth';
import { rateLimitMiddleware } from './middlewares/rateLimit';
import { createCardScene } from './scenes/createCard.scene';
import { topupCardScene } from './scenes/topupCard.scene';
import { AppContext } from './types';
import startCommand from './commands/start';
import depositCommand, { handleDepositChainSelection } from './commands/deposit';

export function createBot(token: string, db: PrismaClient) {
  const bot = new Telegraf<AppContext>(token, {
    telegram: {
      agent: new HttpsAgent({ family: 4 }),
    },
  });

  bot.catch((error, ctx) => {
    const callbackData =
      ctx.callbackQuery && 'data' in ctx.callbackQuery ? ctx.callbackQuery.data : undefined;

    console.error('Telegram bot error', {
      error,
      updateType: ctx.updateType,
      callbackData,
      fromId: ctx.from?.id,
    });
  });

  bot.use(async (ctx, next) => {
    ctx.db = db;
    await next();
  });

  const stage = new Scenes.Stage<AppContext>([
    createCardScene,
    topupCardScene,
  ]);

  bot.use(session());
  bot.use(authMiddleware);
  bot.use(rateLimitMiddleware);
  bot.use(stage.middleware());

  bot.start(startCommand);
  bot.command('deposit', depositCommand);
  bot.command('newcard', (ctx) => ctx.scene.enter('createCard'));
  bot.command('topup', (ctx) => ctx.scene.enter('topupCard'));

  bot.action('menu:newcard', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.scene.enter('createCard');
  });

  bot.action('menu:deposit', async (ctx) => {
    await ctx.answerCbQuery();
    await depositCommand(ctx);
  });

  bot.action(/^deposit:chain:(TRC20|ERC20|ARBITRUM)$/, async (ctx) => {
    const chain = ctx.match[1] as 'TRC20' | 'ERC20' | 'ARBITRUM';
    await handleDepositChainSelection(ctx, chain);
  });

  bot.action('menu:mycards', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.reply('卡片列表将在后续任务实现。');
  });

  bot.action('menu:history', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.reply('交易记录将在后续任务实现。');
  });

  bot.action('menu:referral', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.reply('推荐系统将在后续任务实现。');
  });

  bot.action('menu:settings', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.reply('设置功能将在后续任务实现。');
  });

  return bot;
}
