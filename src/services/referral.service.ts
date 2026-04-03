import { PrismaClient } from '@prisma/client';

export class ReferralService {
  constructor(private readonly db: PrismaClient) {}

  async processEarning(
    referrerReferralCode: string,
    referredUserId: string,
    transactionId: string,
    amountUsd: number,
  ): Promise<void> {
    const referrer = await this.db.user.findUnique({
      where: { referralCode: referrerReferralCode },
      select: { id: true },
    });

    if (!referrer) {
      return;
    }

    const commissionAmount = Number((amountUsd * 0.002).toFixed(6));

    await this.db.referralEarning.create({
      data: {
        userId: referrer.id,
        referredUserId,
        transactionId,
        amount: commissionAmount,
        status: 'pending',
      },
    });
  }
}
