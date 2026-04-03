import { Chain, PrismaClient, Wallet } from '@prisma/client';
import { config } from '../config';
import { TronProvider } from '../providers/blockchain/tron.provider';

export class WalletService {
  constructor(
    private readonly db: PrismaClient,
    private readonly tronProvider: TronProvider = new TronProvider(),
  ) {}

  async ensureDepositAddress(userId: string, chain: Chain): Promise<Wallet> {
    const wallet = await this.db.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new Error(`Wallet not found for user: ${userId}`);
    }

    if (chain !== 'TRC20') {
      throw new Error(`Unsupported deposit chain: ${chain}`);
    }

    if (wallet.depositAddressTrc20) {
      return wallet;
    }

    const depositAddressTrc20 = await this.tronProvider.generateDepositAddress(userId);

    return this.db.wallet.update({
      where: { id: wallet.id },
      data: { depositAddressTrc20 },
    });
  }

  formatDepositInstructions(address: string): string {
    return [
      '📥 TRC20 USDT 充值地址：',
      '',
      address,
      '',
      `• 最小充值: ${config.business.trc20MinDepositUsdt.toFixed(0)} USDT`,
      `• 充值手续费: ${(config.business.depositFeeRate * 100).toFixed(1)}%`,
      `• 预计到账: 1-3 分钟 (${config.business.trc20RequiredConfirmations} 次确认)`,
      '',
      '⚠️ 仅发送 USDT 到此地址，其他代币将无法找回。',
    ].join('\n');
  }
}
