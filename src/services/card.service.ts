import { BinConfig, Card, CardScenario, Prisma, PrismaClient } from '@prisma/client';
import { createCardIssuerProvider } from '../providers/cardIssuer';
import { CardIssuerProvider } from '../providers/cardIssuer/interface';
import {
  DEFAULT_BILLING_ADDRESS,
  SCENARIO_DETAILS,
  SCENARIO_MCC_WHITELIST,
} from '../utils/constants';
import { encrypt } from '../utils/crypto';

export class CardService {
  constructor(
    private readonly db: PrismaClient,
    private readonly issuer: CardIssuerProvider = createCardIssuerProvider(),
  ) {}

  async selectBinForScenario(scenario: CardScenario): Promise<Pick<BinConfig, 'binNumber' | 'brand'>> {
    const bin = await this.db.binConfig.findFirst({
      where: {
        scenario,
        isActive: true,
      },
      orderBy: [
        { priority: 'desc' },
        { successRate: 'desc' },
      ],
      select: {
        binNumber: true,
        brand: true,
      },
    });

    if (bin) {
      return bin;
    }

    const fallback = SCENARIO_DETAILS[scenario];
    return {
      binNumber: fallback.defaultBin,
      brand: fallback.brand,
    };
  }

  async createCardForUser(userId: string, scenario: CardScenario): Promise<Card> {
    const selectedBin = await this.selectBinForScenario(scenario);
    const details = await this.issuer.createCard({
      userId,
      currency: 'USD',
      bin: selectedBin.binNumber,
      spendLimitDaily: 500,
      spendLimitPerTx: 200,
      allowedMccCodes: SCENARIO_MCC_WHITELIST[scenario],
      billingAddress: DEFAULT_BILLING_ADDRESS,
    });

    await this.issuer.setSpendingRules(details.externalCardId, {
      dailyLimit: 500,
      perTransactionLimit: 200,
      allowedMccCodes: SCENARIO_MCC_WHITELIST[scenario],
    });

    return this.db.card.create({
      data: {
        userId,
        externalCardId: details.externalCardId,
        scenario,
        binNumber: details.bin,
        last4: details.last4,
        brand: details.brand,
        encryptedCardNumber: encrypt(details.cardNumber),
        encryptedCvv: encrypt(details.cvv),
        expiryMonth: details.expiryMonth,
        expiryYear: details.expiryYear,
        billingAddress: DEFAULT_BILLING_ADDRESS as unknown as Prisma.InputJsonValue,
      },
    });
  }
}
