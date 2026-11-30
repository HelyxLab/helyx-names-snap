# Support

Helyx Names Snap is maintained by Helyx.

## Getting started

### What does the Snap do?

The Snap connects `.gl1` names and EVM addresses on Genesis L1 through native forward and reverse name resolution in MetaMask.

### How do I install it?

Version `0.1.0` is published on npm and has been validated in MetaMask Flask. MetaMask allowlisting is pending.

Developers can use Snap Install Tester in MetaMask Flask with an isolated test profile:

- Snap ID: `npm:helyx-names-snap`
- Version: `0.1.0`

[Published npm package](https://www.npmjs.com/package/helyx-names-snap/v/0.1.0)

Installation in standard desktop MetaMask depends on allowlisting and subsequent validation. Mobile compatibility remains unverified.

### How do I use name resolution?

Select Genesis L1 and enter a registered `.gl1` name in the MetaMask recipient field.

For reverse resolution in MetaMask Flask, open the native address details dialog and select the Nickname field. A verified Primary Name may appear as a suggestion from Helyx Names.

You can save the suggested name through MetaMask's own contact interface.

Always verify the displayed recipient before confirming a transaction.

See the [functional demonstration](DEMONSTRATION.md).

### Can I register or manage names?

The Snap is read-only. It does not register, renew or transfer names, manage accounts, access private keys, sign messages or submit transactions.

To manage your names, visit the [Helyx Names website](https://helyxnames.helyxlab.workers.dev).

## Troubleshooting

If a name does not resolve:

- Confirm that Genesis L1 is selected.
- Check the spelling and registration status of the name.
- Verify its associated address on the Helyx Names website.
- Check your network connection and try again.

The Snap returns no result when verification fails. MetaMask may temporarily reuse previously cached forward results, including unsuccessful lookups.

## Contact

For questions and general issues, use [GitHub Issues](https://github.com/HelyxLab/helyx-names-snap/issues).

Please include your Snap version, MetaMask version, operating system and a description of the expected and observed behavior.

Use public or synthetic examples. Never share recovery phrases, private keys or sensitive wallet information.

For security vulnerabilities, follow our [security policy](../SECURITY.md) instead of opening a public issue.

## Further reading

- [Privacy](PRIVACY.md)
- [Architecture](ARCHITECTURE.md)
- [Helyx Names](https://helyxnames.helyxlab.workers.dev)
