import { CardScenario } from '@prisma/client';
import { Telegraf } from 'telegraf';
import { AppContext } from '../bot/types';
import { formatScenarioLabel } from './transaction.service';

type TelegramLike = Pick<Telegraf<AppContext>, 'telegram'>;

export class NotificationService {
  constructor(private readonly bot?: TelegramLike) {}

  async sendDepositDetected(
    telegramId: bigint,
    amount: number,
    confirmations: number,
    requiredConfirmations: number,
  ): Promise<void> {
    if (!this.bot) {
      return;
    }

    await this.bot.telegram.sendMessage(
      Number(telegramId),
      [
        '🔄 检测到充值交易',
        `金额: ${amount.toFixed(2)} USDT`,
        `确认进度: ${confirmations}/${requiredConfirmations}`,
        '预计到账: 1-3 分钟',
      ].join('\n'),
    );
  }

  async sendDepositConfirmed(
    telegramId: bigint,
    amount: number,
    fee: number,
    netAmount: number,
    walletBalance: number,
  ): Promise<void> {
    if (!this.bot) {
      return;
    }

    await this.bot.telegram.sendMessage(
      Number(telegramId),
      [
        '✅ 充值成功!',
        `充值: ${amount.toFixed(2)} USDT`,
        `手续费: ${fee.toFixed(2)} USDT`,
        `到账: ${netAmount.toFixed(2)} USD`,
        `当前余额: $${walletBalance.toFixed(2)}`,
      ].join('\n'),
    );
  }

  async sendTransactionAlert(
    telegramId: bigint,
    params: {
      cardLast4: string;
      scenario: CardScenario;
      merchantName: string;
      amount: number;
      balance: number;
      status: string;
      declineReason?: string;
    },
  ): Promise<void> {
    if (!this.bot) {
      return;
    }

    const status = params.status.toLowerCase();
    const lines = [
      status === 'declined' ? '⚠️ 消费被拒绝' : '💳 消费通知',
      `卡片: ${formatScenarioLabel(params.scenario)} (****${params.cardLast4})`,
      `商户: ${params.merchantName}`,
      `金额: -$${params.amount.toFixed(2)}`,
      `余额: $${params.balance.toFixed(2)}`,
      `状态: ${params.status}`,
    ];

    if (params.declineReason) {
      lines.push(`原因: ${params.declineReason}`);
    }

    lines.push(`时间: ${new Date().toISOString()}`);

    await this.bot.telegram.sendMessage(Number(telegramId), lines.join('\n'));
  }
}
