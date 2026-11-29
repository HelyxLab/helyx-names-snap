# Threat model

**Status: Resolver controls implemented; remaining verification and release controls pending.** The primary asset is the correctness of an address presented to a user as the recipient for a `.gl1` name. Reverse names also affect how users identify an address. Lookup data and the integrity of the released bundle are additional assets.

| Threat | Control | Residual exposure |
| --- | --- | --- |
| Wrong network, spoofed namespace or malformed inputs | Require exact CAIP-2 and RPC chain IDs, canonical lowercase `.gl1` names or exact nonzero EVM addresses, and one lookup direction per request. | Names with similar-looking ASCII characters can still be confused. |
| Stale state, reorgs or disagreement | Bound head skew and block age. Require an agreed block hash and timestamp, EIP-1898 reads, and a canonical-height recheck before returning. | A reorg or registry update can occur after the final check. The clock and each RPC's canonicality claims affect freshness. MetaMask can reuse an earlier recipient from its [forward cache](ARCHITECTURE.md#metamask-forward-cache-and-recipient-freshness) without a new Snap invocation. |
| Incorrect code or fabricated registry state | Verify both runtime bytecode responses against the pinned digest and compare same-block resolution results. | RPCs supply the code, block and call responses. Colluding or commonly compromised RPCs can fabricate matching evidence. |
| Invalid or misleading reverse mapping | Require an agreed canonical name and verify its forward result on both providers at the same block. | Registry mappings can change after lookup. A name alone establishes no real-world identity. |
| Malformed or slow RPC responses | Use a method allowlist, strict envelopes and ABI decoding, byte and request limits, and one deadline. Reject redirects and fail closed if either endpoint fails. | A provider can deny resolution by delaying or withholding responses. |
| Lookup tracking | Use fixed HTTPS destinations, omit credentials, and keep lookups out of persistent storage, logs and telemetry. | Each operator can observe and correlate queries with connection metadata. |
| Compromised package or dependency | Minimize dependencies, review the lockfile and bundle, verify manifest integrity against the npm artifact and scan with Snapper. | A compromised build or publisher can ship malicious code with matching metadata. |

Two-RPC agreement is a consistency check. It trusts the providers' view of Genesis L1 and performs no cryptographic verification of consensus, headers or state proofs. The configured endpoints are publicly attributed to distinct Genesis L1 validator operators: [FirstTensor](https://firsttensor.com/networks/genesisl1) and [Vicky_Pulsican](https://github.com/VickyPulsican/GenesisL1-Infrastructure). Shared hosting, upstream infrastructure and correlated failures remain unverified.

See [Architecture](ARCHITECTURE.md) for the lookup sequence, [Privacy](PRIVACY.md) for data exposure and [Security policy](../SECURITY.md) for reporting.
