import crypto from 'node:crypto';

const IV_LENGTH = 16;

function getEncryptionKey() {
  const source = process.env.CARD_ENCRYPTION_KEY;
  if (!source) {
    throw new Error('Missing CARD_ENCRYPTION_KEY');
  }

  const key = Buffer.from(source, 'hex');
  if (key.length !== 32) {
    throw new Error('CARD_ENCRYPTION_KEY must be a 32-byte hex string');
  }

  return key;
}

export function encrypt(plaintext: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}
