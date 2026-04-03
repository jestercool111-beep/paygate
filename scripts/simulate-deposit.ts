import { PrismaClient } from '@prisma/client';
import { config } from '../src/config';
import { TronProvider } from '../src/providers/blockchain/tron.provider';
import { DepositService } from '../src/services/deposit.service';
import { WalletService } from '../src/services/wallet.service';

async function main() {
  const userId = process.argv[2];
  const amount = Number(process.argv[3] ?? 50);

  if (!userId) {
    throw new Error('Usage: npm run simulate:deposit -- <userId> [amount]');
  }

  const db = new PrismaClient();
  const tronProvider = new TronProvider();
  const walletService = new WalletService(db, tronProvider);
  const depositService = new DepositService(db, tronProvider);

  const wallet = await walletService.ensureDepositAddress(userId, 'TRC20');
  if (!wallet.depositAddressTrc20) {
    throw new Error('Failed to provision TRC20 deposit address');
  }

  const txHash = `mock_tx_${Date.now()}`;

  await tronProvider.seedMockTransaction(wallet.depositAddressTrc20, {
    txHash,
    amount,
    confirmations: 1,
  });

  await depositService.tick();

  await tronProvider.seedMockTransaction(wallet.depositAddressTrc20, {
    txHash,
    amount,
    confirmations: config.business.trc20RequiredConfirmations,
  });

  await depositService.tick();

  const updatedWallet = await db.wallet.findUnique({
    where: { id: wallet.id },
    select: {
      balanceUsd: true,
      balanceUsdt: true,
      depositAddressTrc20: true,
    },
  });

  const deposit = await db.deposit.findUnique({
    where: { txHash },
    select: {
      status: true,
      confirmations: true,
      amount: true,
      fee: true,
    },
  });

  console.log(
    JSON.stringify(
      {
        userId,
        txHash,
        deposit,
        wallet: updatedWallet,
      },
      null,
      2,
    ),
  );

  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
