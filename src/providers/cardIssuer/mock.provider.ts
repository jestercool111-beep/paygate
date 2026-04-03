import {
  CardDetails,
  CardIssuerProvider,
  CreateCardParams,
  ExternalTransaction,
  FundResult,
  SpendingRules,
} from './interface';

function randomDigits(length: number): string {
  return Array.from({ length }, () => Math.floor(Math.random() * 10)).join('');
}

export class MockCardIssuer implements CardIssuerProvider {
  async createCard(params: CreateCardParams): Promise<CardDetails> {
    const bin = params.bin ?? '537148';
    const suffix = randomDigits(10);
    const cardNumber = `${bin}${suffix}`;

    return {
      externalCardId: `mock_${Date.now()}`,
      cardNumber,
      cvv: String(Math.floor(Math.random() * 900) + 100),
      expiryMonth: 12,
      expiryYear: new Date().getFullYear() + 2,
      last4: cardNumber.slice(-4),
      bin,
      brand: bin.startsWith('4') ? 'VISA' : 'MASTERCARD',
    };
  }

  async fundCard(_cardId: string, amountUsd: number): Promise<FundResult> {
    return {
      success: true,
      newBalance: amountUsd,
      transactionId: `fund_${Date.now()}`,
    };
  }

  async defundCard(_cardId: string, amountUsd: number): Promise<FundResult> {
    return {
      success: true,
      newBalance: Math.max(0, amountUsd),
      transactionId: `defund_${Date.now()}`,
    };
  }

  async updateCardStatus(_cardId: string, _status: 'active' | 'frozen' | 'cancelled'): Promise<void> {
    return;
  }

  async getCardBalance(_cardId: string): Promise<number> {
    return 0;
  }

  async getTransactions(_cardId: string, _limit = 10): Promise<ExternalTransaction[]> {
    return [];
  }

  async setSpendingRules(_cardId: string, _rules: SpendingRules): Promise<void> {
    return;
  }
}
