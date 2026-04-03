import { Chain } from '@prisma/client';
import { AppContext } from '../types';
import { WalletService } from '../../services/wallet.service';

function chainKeyboard() {
  return {
    inline_keyboard: [
      [{ text: 'TRC20 (推荐, 低手续费)', callback_data: 'deposit:chain:TRC20' }],
      [{ text: 'ERC20', callback_data: 'deposit:chain:ERC20' }],
      [{ text: 'Arbitrum', callback_data: 'deposit:chain:ARBITRUM' }],
    ],
  };
}

export default async function depositCommand(ctx: AppContext) {
  await ctx.reply('选择充值网络：', {
    reply_markup: chainKeyboard(),
  });
}

export async function handleDepositChainSelection(ctx: AppContext, chain: Chain) {
  await ctx.answerCbQuery();

  if (chain !== 'TRC20') {
    await ctx.reply(`${chain} 充值将在后续任务实现，当前仅开放 TRC20。`);
    return;
  }

  const walletService = new WalletService(ctx.db);
  const wallet = await walletService.ensureDepositAddress(ctx.user.id, chain);

  if (!wallet.depositAddressTrc20) {
    throw new Error('TRC20 deposit address was not generated');
  }

  await ctx.reply(walletService.formatDepositInstructions(wallet.depositAddressTrc20));
}
