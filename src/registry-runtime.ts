// Configuration from Helyx Names src/js/registry.production.js at v1.0.0 (131e318).
// Runtime verification adapted from src/js/registry.js at the same revision.
// Copyright (c) 2026 Helyx Names. See LICENSE for the MIT terms.
export const registryAddress = '0x37fC8a647Ef9b366ee9c9181Ca739439c9d292DF';
const expectedDigest = '627881a492bcfc5fbdaa06451ddd4850d1a0901dc39d19222ca9e3527c628f4d';

type RuntimeFailureCode = 'invalid-runtime-code' | 'runtime-digest-failed' | 'runtime-mismatch';

export class RuntimeVerificationFailure extends Error {
  constructor(readonly code: RuntimeFailureCode) {
    super(code);
  }
}

/**
 * Computes a SHA-256 digest using Web Crypto.
 * @param bytes - The input bytes.
 * @returns The lowercase hexadecimal digest.
 */
export async function sha256Hex(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Verifies registry runtime code against the pinned digest.
 * @param code - The runtime bytecode returned by an RPC.
 */
export async function verifyRegistryRuntime(code: string): Promise<void> {
  if (!/^0x(?:[0-9a-fA-F]{2})+$/u.test(code) || /^0x0+$/u.test(code)) {
    throw new RuntimeVerificationFailure('invalid-runtime-code');
  }
  const bytes = new Uint8Array((code.length - 2) / 2);
  for (let index = 0; index < bytes.length; index++) {
    const start = 2 + index * 2;
    bytes[index] = Number.parseInt(code.slice(start, start + 2), 16);
  }

  let digest: string;
  try {
    digest = await sha256Hex(bytes);
  } catch {
    throw new RuntimeVerificationFailure('runtime-digest-failed');
  }
  if (digest !== expectedDigest) throw new RuntimeVerificationFailure('runtime-mismatch');
}
