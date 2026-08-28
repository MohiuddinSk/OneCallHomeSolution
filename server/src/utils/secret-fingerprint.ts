import { createHash } from 'node:crypto';

/** A short comparison aid only; it is not reversible to the original secret. */
export function secretFingerprint(value: string | undefined) {
  return value ? createHash('sha256').update(value).digest('hex').slice(0, 8) : null;
}
