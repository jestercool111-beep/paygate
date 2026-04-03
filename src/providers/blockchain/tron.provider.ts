export interface TronTransaction {
  txHash: string;
  amount: number;
  confirmations: number;
}

const mockTransactions = new Map<string, TronTransaction[]>();
const mockConfirmations = new Map<string, number>();

function randomBase58(length: number): string {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  return Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
}

export class TronProvider {
  async generateDepositAddress(userId: string): Promise<string> {
    const seed = Buffer.from(`${userId}:${Date.now()}`).toString('hex').slice(0, 20).toUpperCase();
    return `T${seed}${randomBase58(13)}`.slice(0, 34);
  }

  async getNewTransactions(address: string, _tokenSymbol: 'USDT'): Promise<TronTransaction[]> {
    return mockTransactions.get(address) ?? [];
  }

  async getTransactionConfirmations(txHash: string): Promise<number> {
    return mockConfirmations.get(txHash) ?? 0;
  }

  async seedMockTransaction(address: string, transaction: TronTransaction): Promise<void> {
    const current = mockTransactions.get(address) ?? [];
    current.push(transaction);
    mockTransactions.set(address, current);
    mockConfirmations.set(transaction.txHash, transaction.confirmations);
  }
}
