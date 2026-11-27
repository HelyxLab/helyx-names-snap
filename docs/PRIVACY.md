# Privacy

**Status: Planned behavior for the initial Snap.**

The [local Flask prototype](FLASK_PROTOTYPE.md) sends fixed diagnostic fixtures only. It logs the lookup direction and acceptance status, with no names or addresses from MetaMask in its logs or RPC requests.

MetaMask passes a chain ID and either a domain or an address to `onNameLookup`. After local validation, the Snap plans to send read-only JSON-RPC requests directly to both [configured Genesis L1 RPCs](ARCHITECTURE.md#registry-configuration). A forward lookup sends the label encoded in calldata. A reverse lookup sends the queried address and may then send the returned label to verify its forward mapping. Both endpoints also receive registry and block queries. ABI encoding leaves the lookup values readable by the endpoint.

HTTPS protects requests in transit. Each RPC service and its infrastructure can see the lookup, source IP or proxy address, timing and request metadata. Operators can log or correlate this data, including across queries. Their retention, sharing practices and operational independence are unverified. Requiring agreement sends the lookup to both operators.

The Snap will keep verification data in memory for the invocation only, omit credentials and reject redirects. The initial version excludes persistent recipient caching, application telemetry and lookup logging. It will avoid forwarding wallet accounts, dapp origins or transaction context as separate fields. An address supplied for reverse resolution is itself lookup data and may be a wallet address.

This document covers the planned Snap. MetaMask, the browser, the existing Helyx Names website and RPC operators handle their own data.
