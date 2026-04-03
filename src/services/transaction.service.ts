import {
  CardScenario,
  PrismaClient,
  TransactionStatus,
  TransactionType,
} from '@prisma/client';
import { NotificationService } from './notification.service';
import { ReferralService } from './referral.service';

export interface TransactionWebhookPayload {
  transactionId: string;
  cardId: string;
  type: string;
  amount: number;
  currency: string;
  merchantName?: string;
  merchantMcc?: string;
  status: string;
  declineReason?: string;
  availableBalance: number;
}

function mapTransactionType(type: string): TransactionType {
  switch (type.toLowerCase()) {
    case 'authorization':
      return 'AUTHORIZATION';
    case 'settlement':
      return 'SETTLEMENT';
    case 'refund':
      return 'REFUND';
    case 'card_topup':
    case 'topup':
      return 'CARD_TOPUP';
    case 'card_withdraw':
    case 'withdraw':
      return 'CARD_WITHDRAW';
    default:
      return 'AUTHORIZATION';
  }
}

function mapTransactionStatus(status: string): TransactionStatus {
  switch (status.toLowerCase()) {
    case 'approved':
      return 'APPROVED';
    case 'declined':
      return 'DECLINED';
    case 'settled':
      return 'SETTLED';
    case 'reversed':
      return 'REVERSED';
    default:
      return 'PENDING';
  }
}

export async function handleTransactionWebhook(
  db: PrismaClient,
  notificationService: NotificationService,
  referralService: ReferralService,
  payload: TransactionWebhookPayload,
) {
  const card = await db.card.findUnique({
    where: { externalCardId: payload.cardId },
    include: { user: true },
  });

  if (!card) {
    console.warn(`Card not found for webhook payload: ${payload.cardId}`);
    return { handled: false as const, reason: 'card_not_found' as const };
  }

  const transaction = await db.transaction.upsert({
    where: { externalTxId: payload.transactionId },
    create: {
      cardId: card.id,
      userId: card.userId,
      externalTxId: payload.transactionId,
      type: mapTransactionType(payload.type),
      amount: payload.amount,
      currency: payload.currency,
      merchantName: payload.merchantName,
      merchantCategory: payload.merchantMcc,
      status: mapTransactionStatus(payload.status),
      declineReason: payload.declineReason,
      settledAt: payload.status.toLowerCase() === 'settled' ? new Date() : undefined,
    },
    update: {
      type: mapTransactionType(payload.type),
      amount: payload.amount,
      currency: payload.currency,
      merchantName: payload.merchantName,
      merchantCategory: payload.merchantMcc,
      status: mapTransactionStatus(payload.status),
      declineReason: payload.declineReason,
      settledAt: payload.status.toLowerCase() === 'settled' ? new Date() : undefined,
    },
  });

  if (payload.status.toLowerCase() === 'approved' || payload.status.toLowerCase() === 'settled') {
    await db.card.update({
      where: { id: card.id },
      data: { balanceUsd: payload.availableBalance },
    });
  }

  await notificationService.sendTransactionAlert(card.user.telegramId, {
    cardLast4: card.last4,
    scenario: card.scenario,
    merchantName: payload.merchantName ?? 'Unknown',
    amount: payload.amount,
    balance: payload.availableBalance,
    status: payload.status,
    declineReason: payload.declineReason,
  });

  if (payload.status.toLowerCase() === 'settled' && card.user.referredBy) {
    await referralService.processEarning(
      card.user.referredBy,
      card.userId,
      transaction.id,
      payload.amount,
    );
  }

  return {
    handled: true as const,
    transactionId: transaction.id,
  };
}

export function formatScenarioLabel(scenario: CardScenario): string {
  switch (scenario) {
    case 'AI_TOOLS':
      return 'AI 工具卡';
    case 'CLOUD_SERVICES':
      return '云服务卡';
    case 'AD_PLATFORMS':
      return '广告投放卡';
    case 'GENERAL':
    default:
      return '通用消费卡';
  }
}
