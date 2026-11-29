# Privacy

**Status: M8.4.6 handler data flow.** The functional `onNameLookup` handler uses the verified resolvers.

The separate compatibility tests use fixed historical fixtures and block queries. Live wallet lookups do not run those probes. The functional Snap emits no lookup or error logs.

When invoked, the verified resolvers send read-only JSON-RPC requests directly to both [configured Genesis L1 RPCs](ARCHITECTURE.md#registry-configuration). They send chain, block, and registry runtime queries before sending lookup calldata. After both runtime checks pass, a forward lookup sends the bare label to both providers. A reverse lookup sends the queried address to both providers. If they agree on a nonempty primary name, a follow-up call sends that name's bare label to both providers to verify that it resolves back to the queried address at the same block. Two empty reverse responses produce no label request. The providers can read the address or label from ABI calldata and correlate the calls with the selected block and request timing. A failed later check can prevent a result after lookup data has already been sent.

HTTPS protects requests in transit. Each RPC service and its infrastructure can see the lookup, source IP or proxy address, timing and request metadata. Operators can log or correlate this data, including across queries. The endpoints are publicly attributed to [FirstTensor](https://firsttensor.com/networks/genesisl1) and [Vicky_Pulsican](https://github.com/VickyPulsican/GenesisL1-Infrastructure). FirstTensor publishes a [privacy policy](https://firsttensor.com/privacy) covering public RPC requests. Actual retention, sharing practices and shared infrastructure remain independently unverified. Requiring agreement sends the lookup to both operators.

The resolvers keep verification data in memory for the invocation, omit credentials, and reject redirects. They emit no lookup logs or application telemetry and keep no persistent recipient cache. Requests carry no separate wallet account list, dapp origin, or transaction context. The queried address itself may be a wallet address.

MetaMask manages its own data. The inspected Flask release keeps completed forward results in a wallet-side in-memory cache and passes the entered domain to the extension's own logger. The Snap has no control over that cache or logger. [Flask source](https://github.com/MetaMask/metamask-extension/blob/v13.59.0-flask.0/ui/ducks/domains.js#L218-L254) · [Cache and freshness](ARCHITECTURE.md#metamask-forward-cache-and-recipient-freshness)
