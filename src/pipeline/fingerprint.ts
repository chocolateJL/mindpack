import crypto from 'node:crypto';

export function canonicalizeText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .toLowerCase();
}

export function computeCanonicalHash(parts: string[]): string {
  const joined = parts.map(canonicalizeText).join('\n---\n');
  const hex = crypto.createHash('sha256').update(joined, 'utf8').digest('hex');
  return `sha256:${hex}`;
}

export function tokenizeCjkAndLatin(text: string): string[] {
  const norm = canonicalizeText(text);
  const tokens: string[] = [];

  // Latin / alphanumeric words
  const words = norm.match(/[a-z0-9_+#.-]{2,}/g) ?? [];
  tokens.push(...words);

  // CJK unigrams + bigrams for robust Chinese/Japanese/Korean similarity & search
  const cjkRuns = norm.match(/[\u4e00-\u9fff]+/g) ?? [];
  for (const run of cjkRuns) {
    for (let i = 0; i < run.length; i++) {
      if (i + 1 < run.length) {
        tokens.push(run.slice(i, i + 2));
      } else if (run.length === 1) {
        tokens.push(run);
      }
    }
  }
  return tokens;
}

export function computeSimHash64(text: string): string {
  const tokens = tokenizeCjkAndLatin(text);
  const weights = new Int32Array(64);

  for (const token of tokens) {
    const digest = crypto.createHash('sha256').update(token).digest();
    const high = digest.readBigUInt64BE(0);
    for (let bit = 0; bit < 64; bit++) {
      const isOne = ((high >> BigInt(bit)) & 1n) === 1n;
      weights[bit] += isOne ? 1 : -1;
    }
  }

  let hash = 0n;
  for (let bit = 0; bit < 64; bit++) {
    if (weights[bit] > 0) {
      hash |= 1n << BigInt(bit);
    }
  }
  return `0x${hash.toString(16).padStart(16, '0')}`;
}

export function simHashHammingDistance(aHex: string, bHex: string): number {
  const a = BigInt(aHex);
  const b = BigInt(bHex);
  let xor = a ^ b;
  let dist = 0;
  while (xor > 0n) {
    xor &= xor - 1n;
    dist += 1;
  }
  return dist;
}

export function computeMerkleRoot(hashes: string[]): string {
  if (hashes.length === 0) {
    return `sha256:${crypto.createHash('sha256').update('empty-pack').digest('hex')}`;
  }
  let level = [...hashes]
    .sort()
    .map((h) => crypto.createHash('sha256').update(h, 'utf8').digest('hex'));

  while (level.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = level[i + 1] ?? left;
      next.push(crypto.createHash('sha256').update(`${left}:${right}`, 'utf8').digest('hex'));
    }
    level = next;
  }
  return `sha256:${level[0]}`;
}

/**
 * Reserved encryption envelope aligned with the overall design doc
 * (local symmetric encryption before optional upload / on-chain listing).
 */
export function encryptBufferWithPassphrase(
  plain: Buffer,
  passphrase: string,
): { envelope: string; encryptedBlobHash: string } {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(passphrase, salt, 32, { N: 16384, r: 8, p: 1 });
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  const envelope = JSON.stringify({
    spec: 'mindpack-encrypted-unit/0.1',
    kdf: 'scrypt',
    cipher: 'aes-256-gcm',
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  });
  const encryptedBlobHash = `sha256:${crypto.createHash('sha256').update(envelope, 'utf8').digest('hex')}`;
  return { envelope, encryptedBlobHash };
}
