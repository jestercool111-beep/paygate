export interface CardIssuerProvider {
  createCard(params: CreateCardParams): Promise<CardDetails>;
  fundCard(cardId: string, amountUsd: number): Promise<FundResult>;
  defundCard(cardId: string, amountUsd: number): Promise<FundResult>;
  updateCardStatus(cardId: string, status: 'active' | 'frozen' | 'cancelled'): Promise<void>;
  getCardBalance(cardId: string): Promise<number>;
  getTransactions(cardId: string, limit?: number): Promise<ExternalTransaction[]>;
  setSpendingRules(cardId: string, rules: SpendingRules): Promise<void>;
}

export interface CreateCardParams {
  userId: string;
  currency: 'USD';
  bin?: string;
  spendLimitDaily: number;
  spendLimitPerTx: number;
  allowedMccCodes?: string[];
  billingAddress: BillingAddress;
}

export interface CardDetails {
  externalCardId: string;
  cardNumber: string;
  cvv: string;
  expiryMonth: number;
  expiryYear: number;
  last4: string;
  bin: string;
  brand: 'VISA' | 'MASTERCARD';
}

export interface SpendingRules {
  dailyLimit?: number;
  perTransactionLimit?: number;
  allowedMccCodes?: string[];
  blockedMccCodes?: string[];
  allowedMerchantNames?: string[];
}

export interface BillingAddress {
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface FundResult {
  success: boolean;
  newBalance: number;
  transactionId?: string;
}

export interface ExternalTransaction {
  id: string;
  amount: number;
  currency: string;
  merchantName: string;
  merchantCategory: string;
  status: 'pending' | 'approved' | 'declined' | 'settled' | 'reversed';
  declineReason?: string;
  createdAt: Date;
}
