import { Deposit, DepositStatus, PrismaClient } from '@prisma/client';
import { config } from '../config';
import { TronProvider, TronTransaction } from '../providers/blockchain/tron.provider';
import { NotificationService } from './notification.service';

export class DepositService {
  constructor(
    private readonly db: PrismaClient,
    private readonly tronProvider: TronProvider = new TronProvider(),
    private readonly notificationService: NotificationService = new NotificationService(),
  ) {}

  async scanTrc20Deposits(): Promise<void> {
    const wallets = await this.db.wallet.findMany({
      where: {
        depositAddressTrc20: { not: null },
      },
      include: { user: true },
    });

    for (const wallet of wallets) {
      if (!wallet.depositAddressTrc20) {
        continue;
      }

      const transactions = await this.tronProvider.getNewTransactions(wallet.depositAddressTrc20, 'USDT');
      for (const tx of transactions) {
        await this.recordDeposit(wallet.id, wallet.user.telegramId, tx);
      }
    }
  }

  async processPendingDeposits(): Promise<void> {
    const deposits = await this.db.deposit.findMany({
      where: {
        chain: 'TRC20',
        status: { in: ['PENDING', 'CONFIRMING'] satisfies DepositStatus[] },
      },
      include: {
        wallet: {
          include: { user: true },
        },
      },
    });

    for (const deposit of deposits) {
      const confirmations = await this.tronProvider.getTransactionConfirmations(deposit.txHash);
      const required = config.business.trc20RequiredConfirmations;

      if (confirmations >= required && deposit.status !== 'CONFIRMED') {
        await this.confirmDeposit(deposit, confirmations);
      } else if (deposit.status === 'PENDING') {
        await this.db.deposit.update({
          where: { id: deposit.id },
          data: {
            status: 'CONFIRMING',
            confirmations,
          },
        });
      }
    }
  }

  async tick(): Promise<void> {
    await this.scanTrc20Deposits();
    await this.processPendingDeposits();
  }

  private async recordDeposit(walletId: string, telegramId: bigint, tx: TronTransaction): Promise<void> {
    const existing = await this.db.deposit.findUnique({
      where: { txHash: tx.txHash },
    });

    if (existing) {
      return;
    }

    const fee = tx.amount * config.business.depositFeeRate;

    await this.db.deposit.create({
      data: {
        walletId,
        txHash: tx.txHash,
        chain: 'TRC20',
        amount: tx.amount,
        fee,
        status: 'PENDING',
        confirmations: tx.confirmations,
      },
    });

    await this.notificationService.sendDepositDetected(
      telegramId,
      tx.amount,
      tx.confirmations,
      config.business.trc20RequiredConfirmations,
    );
  }

  private async confirmDeposit(deposit: Deposit & {
    wallet: {
      id: string;
      balanceUsd: unknown;
      user: { telegramId: bigint };
    };
  }, confirmations: number): Promise<void> {
    const gross = Number(deposit.amount.toString());
    const fee = Number(deposit.fee.toString());
    const netAmount = gross - fee;

    const [, wallet] = await this.db.$transaction([
      this.db.deposit.update({
        where: { id: deposit.id },
        data: {
          status: 'CONFIRMED',
          confirmations,
          confirmedAt: new Date(),
        },
      }),
      this.db.wallet.update({
        where: { id: deposit.wallet.id },
        data: {
          balanceUsd: { increment: netAmount },
          balanceUsdt: { increment: gross },
        },
      }),
    ]);

    await this.notificationService.sendDepositConfirmed(
      deposit.wallet.user.telegramId,
      gross,
      fee,
      netAmount,
      Number(wallet.balanceUsd.toString()),
    );
  }
}
