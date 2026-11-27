import type { OnNameLookupHandler } from '@metamask/snaps-sdk';
import { runCompatibilityProbes } from './probes.ts';

const chain = 'eip155:29';
const domainPattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.gl1$/u;
const addressPattern = /^0x[0-9a-fA-F]{40}$/u;

export const onNameLookup: OnNameLookupHandler = async (request) => {
  const { chainId, domain, address } = request ?? {};
  const direction = domain !== undefined && address === undefined ? 'forward'
    : address !== undefined && domain === undefined ? 'reverse' : 'invalid';
  const validDomain = typeof domain === 'string' && domain.endsWith('.gl1') && domainPattern.test(domain);
  const validAddress = typeof address === 'string' && address.length === 42
    && addressPattern.test(address) && address !== '0x0000000000000000000000000000000000000000';
  const accepted = chainId === chain
    && ((direction === 'forward' && validDomain) || (direction === 'reverse' && validAddress));

  console.info('[Helyx Flask] dispatch', JSON.stringify({
    chain: chainId === chain ? 'target' : 'other',
    direction,
    accepted,
  }));
  if (accepted) {
    try {
      await runCompatibilityProbes();
    } catch {
      console.info('[Helyx Flask] probes unavailable');
    }
  }
  return null;
};
