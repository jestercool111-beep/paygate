import { AppContext } from '../types';
import { mainMenuKeyboard } from '../keyboards';

function formatBalance(balance: { toString(): string } | string | number | null | undefined): string {
  const numeric = Number(balance?.toString() ?? 0);
  return numeric.toFixed(2);
}

export default async function startCommand(ctx: AppContext) {
  const cardCount = await ctx.db.card.count({
    where: { userId: ctx.user.id },
  });

  const walletBalance = formatBalance(ctx.user.wallet?.balanceUsd);
  const username = ctx.from?.first_name ?? ctx.from?.username ?? 'there';

  await ctx.reply(
    [
      `🤖 AI PayGate — 欢迎你，${username}`,
      '',
      '面向 AI 工具、云服务和广告投放的虚拟卡支付助手。',
      `余额: $${walletBalance} USD | 卡片: ${cardCount} 张`,
      '',
      '请选择下面的快捷入口继续操作。',
    ].join('\n'),
    {
      reply_markup: mainMenuKeyboard(),
    },
  );
}
