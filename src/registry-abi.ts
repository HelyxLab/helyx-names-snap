// Adapted from Helyx Names src/js/registry.js at v1.0.0 (131e318).
// Copyright (c) 2026 Helyx Names. See LICENSE for the MIT terms.
const resolveSelector = '0x461a4478';
const reverseResolveSelector = '0x9af8b7aa';
const suffix = '.gl1';
const maxNameBytes = 63 + suffix.length;
const wordBytes = 32;
const wordHexLength = 2 * wordBytes;
const addressHexLength = 40;
const addressPadding = '0'.repeat(wordHexLength - addressHexLength);
const zeroAddress = '0x' + '0'.repeat(addressHexLength);

const namePattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.gl1$/u;
const addressPattern = /^0x[0-9a-fA-F]{40}$/u;
const forwardResultPattern = /^0x[0-9a-fA-F]{64}$/u;
const reverseResultPattern = /^0x(?:[0-9a-fA-F]{64}){2,5}$/u;

/**
 * Checks whether a value is a canonical .gl1 name.
 * @param value - The candidate name.
 * @returns Whether the name is valid.
 */
export function isGl1Name(value: unknown): value is string {
  return typeof value === 'string' && value.length <= maxNameBytes
    && value.endsWith(suffix) && namePattern.test(value);
}

/**
 * Checks whether a value is a nonzero EVM address.
 * @param value - The candidate address.
 * @returns Whether the address is valid.
 */
export function isLookupAddress(value: unknown): value is string {
  return typeof value === 'string' && value.length === 2 + addressHexLength
    && value !== zeroAddress && addressPattern.test(value);
}

/**
 * Encodes an unsigned ABI word.
 * @param value - The numeric value.
 * @returns The padded hexadecimal word.
 */
function uintWord(value: number): string {
  return value.toString(16).padStart(wordHexLength, '0');
}

/**
 * Calculates the padded ABI hexadecimal length.
 * @param length - The byte length.
 * @returns The padded hexadecimal length.
 */
function paddedHexLength(length: number): number {
  return Math.ceil(length / wordBytes) * wordHexLength;
}

/**
 * Encodes a forward registry lookup.
 * @param name - The canonical .gl1 name.
 * @returns ABI-encoded calldata.
 */
export function encodeResolveCall(name: unknown): string {
  if (!isGl1Name(name)) throw new TypeError('invalid-resolve-name');
  const label = name.slice(0, -suffix.length);
  const bytes = new TextEncoder().encode(label);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return resolveSelector + uintWord(wordBytes) + uintWord(bytes.length)
    + hex.padEnd(paddedHexLength(bytes.length), '0');
}

/**
 * Encodes a reverse registry lookup.
 * @param address - The nonzero EVM address.
 * @returns ABI-encoded calldata.
 */
export function encodeReverseResolveCall(address: unknown): string {
  if (!isLookupAddress(address)) throw new TypeError('invalid-reverse-address');
  return reverseResolveSelector + addressPadding + address.slice(2).toLowerCase();
}

/**
 * Decodes a strictly validated forward lookup result.
 * @param result - The RPC call result.
 * @returns The resolved address or null.
 */
export function decodeResolveResult(result: unknown): string | null {
  if (typeof result !== 'string' || result.length !== 2 + wordHexLength
    || !forwardResultPattern.test(result) || !result.startsWith('0x' + addressPadding)) {
    throw new TypeError('invalid-resolve-result');
  }

  const address = '0x' + result.slice(2 + addressPadding.length).toLowerCase();
  return address === zeroAddress ? null : address;
}

/**
 * Decodes a strictly validated reverse lookup result.
 * @param result - The RPC call result.
 * @returns The canonical name or null.
 */
export function decodeReverseResolveResult(result: unknown): string | null {
  const invalid = (): TypeError => new TypeError('invalid-reverse-result');
  const lengthStart = 2 + wordHexLength;
  const dataStart = lengthStart + wordHexLength;
  if (typeof result !== 'string' || result.length < dataStart
    || result.length > dataStart + paddedHexLength(maxNameBytes)
    || !reverseResultPattern.test(result) || result.slice(2, lengthStart) !== uintWord(wordBytes)) {
    throw invalid();
  }

  const length = BigInt('0x' + result.slice(lengthStart, dataStart));
  if (length > BigInt(maxNameBytes)) throw invalid();
  const byteLength = Number(length);
  const dataEnd = dataStart + 2 * byteLength;
  if (result.length !== dataStart + paddedHexLength(byteLength) || /[^0]/u.test(result.slice(dataEnd))) {
    throw invalid();
  }
  if (byteLength === 0) return null;

  const bytes = new Uint8Array(byteLength);
  for (let index = 0; index < byteLength; index++) {
    const start = dataStart + index * 2;
    bytes[index] = Number.parseInt(result.slice(start, start + 2), 16);
  }

  let name: string;
  try {
    // Preserve any BOM as data so namespace validation rejects it.
    name = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw invalid();
  }
  if (!isGl1Name(name)) throw invalid();
  return name;
}
