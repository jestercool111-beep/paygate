import { config } from '../../config';
import { MockCardIssuer } from './mock.provider';
import { CardIssuerProvider } from './interface';

export function createCardIssuerProvider(): CardIssuerProvider {
  switch (config.cardIssuer.provider) {
    case 'mock':
      return new MockCardIssuer();
    default:
      throw new Error(`Unsupported card issuer provider: ${config.cardIssuer.provider}`);
  }
}
