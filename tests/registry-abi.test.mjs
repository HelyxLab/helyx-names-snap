import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  decodeResolveResult,
  decodeReverseResolveResult,
  encodeResolveCall,
  encodeReverseResolveCall,
  isGl1Name,
  isLookupAddress,
} from '../dist/test/src/registry-abi.js';

const resolveSelector = '0x461a4478';
const reverseSelector = '0x9af8b7aa';
const address = '0xaBcdEf0123456789aBCdeF0123456789abCDef01';
const zeroAddress = '0x' + '00'.repeat(20);
const zeroWord = '00'.repeat(32);
const offsetWord = '00'.repeat(31) + '20';
const oneWord = '00'.repeat(31) + '01';
const addressWord = '00'.repeat(12) + address.slice(2);

function dynamicWord(length) {
  const word = Buffer.alloc(32);
  word.writeBigUInt64BE(BigInt(length), 24);
  return word.toString('hex');
}

function stringResult(bytes) {
  const padding = Buffer.alloc((32 - bytes.length % 32) % 32);
  return '0x' + offsetWord + dynamicWord(bytes.length) + Buffer.concat([bytes, padding]).toString('hex');
}

function rejectWith(fn, value, message) {
  assert.throws(() => fn(value), { name: 'TypeError', message });
}

test('resolve calldata matches the pinned selector and encodes a bare label', () => {
  assert.equal(encodeResolveCall('helyx.gl1'),
    resolveSelector + offsetWord + '00'.repeat(31) + '05' + '68656c7978' + '00'.repeat(27));
  assert.equal(encodeResolveCall('a.gl1'), resolveSelector + offsetWord + oneWord + '61' + '00'.repeat(31));

  for (let length = 1; length <= 63; length++) {
    const label = length < 3 ? '1'.repeat(length) : 'a' + '-'.repeat(length - 2) + '0';
    assert.equal(encodeResolveCall(label + '.gl1'),
      resolveSelector + stringResult(Buffer.from(label, 'utf8')).slice(2), `label length ${length}`);
  }
});

test('forward names must be canonical single-label .gl1 names', () => {
  for (const name of [
    undefined, null, 1, ['a.gl1'], new String('a.gl1'), '', 'a', '.gl1', 'A.gl1', 'a.GL1', 'a.eth',
    'a.b.gl1', 'a_.gl1', '-a.gl1', 'a-.gl1', 'a.gl1.', 'gl1:a.gl1', 'http://a.gl1',
    ' a.gl1', 'a.gl1 ', 'a.gl1\n', 'a\0.gl1', 'а.gl1', 'é.gl1', 'e\u0301.gl1',
    'a'.repeat(64) + '.gl1',
  ]) {
    assert.equal(isGl1Name(name), false);
    rejectWith(encodeResolveCall, name, 'invalid-resolve-name');
  }
  for (const name of ['1.gl1', 'a-b.gl1', 'xn--abc.gl1', 'a'.repeat(63) + '.gl1']) {
    assert.equal(isGl1Name(name), true);
  }
});

test('reverse calldata left-pads a nonzero address and canonicalizes hex case', () => {
  assert.equal(isLookupAddress(address), true);
  assert.equal(encodeReverseResolveCall(address), reverseSelector + addressWord.toLowerCase());
  for (const invalid of [
    null, 0, {}, new String(address), '0x', zeroAddress, address.slice(0, -1), address + '0',
    address + '\n', ' ' + address, address.slice(2), '0X' + address.slice(2), '0xg' + address.slice(3),
  ]) {
    assert.equal(isLookupAddress(invalid), false);
    rejectWith(encodeReverseResolveCall, invalid, 'invalid-reverse-address');
  }
});

test('forward decoding accepts only one padded word and maps zero to null', () => {
  assert.equal(decodeResolveResult('0x' + addressWord), address.toLowerCase());
  assert.equal(decodeResolveResult('0x' + zeroWord), null);
  for (const result of [
    undefined, null, 0, {}, '', '0x', address, '0x' + addressWord.slice(0, -2),
    '0x' + addressWord + zeroWord, '0x' + addressWord + '0', '0x' + addressWord + '\n',
    '0x1' + addressWord.slice(1), '0x' + addressWord.slice(0, -1) + 'g',
    '0X' + addressWord, resolveSelector + addressWord,
  ]) {
    rejectWith(decodeResolveResult, result, 'invalid-resolve-result');
  }
});

test('reverse decoding accepts every supported canonical byte length and exactly one empty encoding', () => {
  assert.equal(decodeReverseResolveResult('0x' + offsetWord + zeroWord), null);
  for (let length = 1; length <= 63; length++) {
    const name = 'b'.repeat(length) + '.gl1';
    assert.equal(decodeReverseResolveResult(stringResult(Buffer.from(name))), name, `name length ${name.length}`);
  }
  const containsHexLetters = stringResult(Buffer.from('az-gl1.gl1'));
  assert.equal(decodeReverseResolveResult('0x' + containsHexLetters.slice(2).toUpperCase()), 'az-gl1.gl1');
});

test('reverse decoding rejects noncanonical offsets, lengths, padding and extra or missing data', () => {
  const encoded = stringResult(Buffer.from('a.gl1'));
  const max = stringResult(Buffer.from('z'.repeat(63) + '.gl1'));
  for (const result of [
    undefined, null, [], {}, '', '0x', '0x' + offsetWord, '0X' + encoded.slice(2), encoded + '\n',
    encoded.slice(0, -2), encoded + '0', encoded + zeroWord, max + zeroWord,
    '0x' + zeroWord + encoded.slice(66),
    '0x' + dynamicWord(31) + encoded.slice(66),
    '0x' + dynamicWord(64) + zeroWord + encoded.slice(66),
    '0x' + 'ff'.repeat(32) + encoded.slice(66),
    '0x' + offsetWord + zeroWord + zeroWord,
    '0x' + offsetWord + oneWord + zeroWord,
    '0x' + offsetWord + dynamicWord(67) + encoded.slice(130),
    '0x' + offsetWord + 'ff'.repeat(32) + encoded.slice(130),
    '0x' + offsetWord + dynamicWord(68) + max.slice(130),
    encoded.slice(0, -1) + '1',
    encoded.slice(0, -1) + 'g',
    reverseSelector + encoded.slice(2),
  ]) {
    rejectWith(decodeReverseResolveResult, result, 'invalid-reverse-result');
  }
});

test('reverse decoding rejects malformed UTF-8 and names outside the .gl1 namespace', () => {
  for (const invalid of [
    ['bare label', Buffer.from('helyx')],
    ['another TLD', Buffer.from('a.eth')],
    ['uppercase', Buffer.from('A.gl1')],
    ['uppercase TLD', Buffer.from('a.GL1')],
    ['missing label', Buffer.from('.gl1')],
    ['nested label', Buffer.from('a.b.gl1')],
    ['leading hyphen', Buffer.from('-a.gl1')],
    ['trailing hyphen', Buffer.from('a-.gl1')],
    ['control byte', Buffer.from('a\0.gl1')],
    ['whitespace', Buffer.from('a.gl1\n')],
    ['non-ASCII', Buffer.from('é.gl1')],
    ['Unicode lookalike', Buffer.from('а.gl1')],
    ['BOM', Buffer.from('\ufeffa.gl1')],
    ['oversize label', Buffer.from('a'.repeat(64) + '.gl1')],
    ['overlong UTF-8', Buffer.from([0xc1, 0xa1, 46, 103, 108, 49])],
    ['isolated continuation', Buffer.from([0x80, 46, 103, 108, 49])],
    ['encoded surrogate', Buffer.from([0xed, 0xa0, 0x80, 46, 103, 108, 49])],
    ['truncated sequence', Buffer.from([97, 46, 103, 108, 49, 0xe2, 0x82])],
    ['outside Unicode range', Buffer.from([0xf4, 0x90, 0x80, 0x80, 46, 103, 108, 49])],
  ]) {
    const [label, bytes] = invalid;
    assert.throws(() => decodeReverseResolveResult(stringResult(bytes)), { message: 'invalid-reverse-result' }, label);
  }
});
