import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const initializationVectorLength = 12;
const authenticationTagLength = 16;
const decoyPurpose = Buffer.from('registration-continuation-decoy');

export type EncryptedAuthenticationLink = {
  encryptionKeyId: string;
  encryptedLinkSecret: string;
};

export class AuthenticationLinkCipher {
  constructor(
    private readonly keyId: string,
    private readonly key: Uint8Array,
  ) {
    if (key.length !== 32) {
      throw new Error('Authentication link encryption key must be 32 bytes');
    }
  }

  encrypt(secret: string): EncryptedAuthenticationLink {
    const initializationVector = randomBytes(initializationVectorLength);
    const cipher = createCipheriv(
      'aes-256-gcm',
      this.key,
      initializationVector,
    );
    const ciphertext = Buffer.concat([
      cipher.update(secret, 'utf8'),
      cipher.final(),
    ]);
    const payload = Buffer.concat([
      initializationVector,
      cipher.getAuthTag(),
      ciphertext,
    ]);

    return {
      encryptionKeyId: this.keyId,
      encryptedLinkSecret: payload.toString('base64url'),
    };
  }

  /**
   * A secret with the exact shape of an issued token (32 bytes) that belongs
   * to nobody and only says, to this server, until when it looks pending.
   */
  sealDecoy(expiresAt: Date): string {
    const initializationVector = randomBytes(initializationVectorLength);
    const cipher = createCipheriv(
      'aes-256-gcm',
      this.key,
      initializationVector,
    );
    cipher.setAAD(decoyPurpose);
    const expiry = Buffer.alloc(4);
    expiry.writeUInt32BE(Math.floor(expiresAt.getTime() / 1_000));
    const ciphertext = Buffer.concat([cipher.update(expiry), cipher.final()]);
    return Buffer.concat([
      initializationVector,
      cipher.getAuthTag(),
      ciphertext,
    ]).toString('base64url');
  }

  /** The end of a decoy this server sealed; null for anything else. */
  openDecoy(secret: string): Date | null {
    const payload = Buffer.from(secret, 'base64url');
    const headerLength = initializationVectorLength + authenticationTagLength;
    if (payload.length !== headerLength + 4) return null;
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.key,
      payload.subarray(0, initializationVectorLength),
    );
    decipher.setAAD(decoyPurpose);
    decipher.setAuthTag(
      payload.subarray(initializationVectorLength, headerLength),
    );
    try {
      const expiry = Buffer.concat([
        decipher.update(payload.subarray(headerLength)),
        decipher.final(),
      ]);
      return new Date(expiry.readUInt32BE() * 1_000);
    } catch {
      return null;
    }
  }

  decrypt(ciphertext: string, keyId = this.keyId): Promise<string> {
    if (keyId !== this.keyId) {
      throw new Error('Unknown authentication link encryption key');
    }

    const payload = Buffer.from(ciphertext, 'base64url');
    const initializationVector = payload.subarray(
      0,
      initializationVectorLength,
    );
    const authenticationTag = payload.subarray(
      initializationVectorLength,
      initializationVectorLength + authenticationTagLength,
    );
    const encryptedSecret = payload.subarray(
      initializationVectorLength + authenticationTagLength,
    );
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.key,
      initializationVector,
    );
    decipher.setAuthTag(authenticationTag);

    return Promise.resolve(
      Buffer.concat([
        decipher.update(encryptedSecret),
        decipher.final(),
      ]).toString('utf8'),
    );
  }
}
