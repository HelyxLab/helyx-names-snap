import type { AddressLookupResult, DomainLookupResult, OnNameLookupHandler } from '@metamask/snaps-sdk';
import { resolveVerifiedForward } from './forward-resolver.ts';
import { isGl1Name, isLookupAddress } from './registry-abi.ts';
import { resolveVerifiedReverse } from './reverse-resolver.ts';

const chain = 'eip155:29';
const protocol = 'Helyx Names';

export const onNameLookup: OnNameLookupHandler = async (request) => {
  try {
    if (!request || typeof request !== 'object' || Array.isArray(request)
      || !Object.hasOwn(request, 'chainId') || request.chainId !== chain) return null;

    const { domain, address } = request;
    if (address === undefined && Object.hasOwn(request, 'domain') && isGl1Name(domain)) {
      const { address: resolvedAddress } = await resolveVerifiedForward(domain);
      return resolvedAddress === null ? null : {
        resolvedAddresses: [{ resolvedAddress, protocol, domainName: domain }],
      } satisfies DomainLookupResult;
    }
    if (domain === undefined && Object.hasOwn(request, 'address') && isLookupAddress(address)) {
      const { name: resolvedDomain } = await resolveVerifiedReverse(address);
      return resolvedDomain === null ? null : {
        resolvedDomains: [{ resolvedDomain, protocol }],
      } satisfies AddressLookupResult;
    }
  } catch {
    return null;
  }
  return null;
};
