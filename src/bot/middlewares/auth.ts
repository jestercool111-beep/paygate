import { MiddlewareFn } from 'telegraf';
import { AppContext } from '../types';

function extractReferralCode(text?: string): string | undefined {
  if (!text) {
    return undefined;
  }

  const match = text.match(/\/start\s+ref_(\S+)/);
  return match?.[1];
}

function extractMessageText(ctx: AppContext): string | undefined {
  if (!ctx.message || !('text' in ctx.message)) {
    return undefined;
  }

  return ctx.message.text;
}

export const authMiddleware: MiddlewareFn<AppContext> = async (ctx, next) => {
  if (!ctx.from) {
    await next();
    return;
  }

  const telegramId = BigInt(ctx.from.id);
  let user = await ctx.db.user.findUnique({
    where: { telegramId },
    include: { wallet: true },
  });

  if (!user) {
    const referralCode = extractReferralCode(extractMessageText(ctx));

    let referredBy: string | undefined;
    if (referralCode) {
      const referrer = await ctx.db.user.findUnique({
        where: { referralCode },
        select: { referralCode: true },
      });
      referredBy = referrer?.referralCode;
    }

    user = await ctx.db.user.create({
      data: {
        telegramId,
        telegramUsername: ctx.from.username,
        referredBy,
        wallet: { create: {} },
      },
      include: { wallet: true },
    });
  }

  ctx.user = user;
  await next();
};
