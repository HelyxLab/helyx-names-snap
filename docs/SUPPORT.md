# Helyx Names Support

Helyx Names is maintained by Helyx.

**Status:** Version 0.1.0 published on npm and validated in MetaMask Flask.
Standard MetaMask installation remains pending allowlisting.

## Frequently asked questions

### What does Helyx Names do?

Helyx Names resolves .gl1 names to EVM addresses on Genesis L1.
It also supports verified reverse lookup when MetaMask requests
address-based name resolution.

### How do I install it?

After the Snap is allowlisted, use its official MetaMask Snaps
Directory listing. Verify the publisher, package name and
requested permissions before confirming installation.

The published [npm package](https://www.npmjs.com/package/helyx-names-snap/v/0.1.0) is available for developer
validation in MetaMask Flask via Snap Install Tester. Use Snap ID
`npm:helyx-names-snap` and version `0.1.0` in an isolated test profile.
Do not interpret npm availability as approval for standard MetaMask.
Public installation through the official directory remains pending.

### How do I use it?

Select Genesis L1 in a supported MetaMask extension and enter
a registered .gl1 name in the recipient field.

For reverse lookup, open the native address details dialog
where available. Selecting the Nickname field can display
a verified Primary Name attributed to Helyx Names.

The suggested name can be saved using MetaMask's own contact
interface.

Always verify the resolved recipient before confirming a
transaction.

### What does it not do?

The Snap does not register, renew or transfer names.
It does not manage accounts, access private keys, sign messages
or submit transactions.

Name management is available through the official
[Helyx Names website](https://helyxnames.helyxlab.workers.dev).

### What if a name does not resolve?

- Confirm that Genesis L1 is selected.
- Check the spelling and registration status of the name.
- Verify its associated EVM address on the Helyx Names website.
- Try again when network connectivity is available.

The Snap returns no result when verification fails.
MetaMask may temporarily reuse cached lookup results.

Native forward and reverse lookup have been demonstrated
in MetaMask Flask.

Standard desktop MetaMask compatibility remains pending
allowlisting and validation. Mobile compatibility is unverified.

See the [functional demonstration](DEMONSTRATION.md).

### How do I contact support?

The designated public support channel is
[GitHub Issues](https://github.com/HelyxLab/helyx-names-snap/issues).

Include the Snap version, MetaMask version, operating system,
expected behavior and observed behavior.

Use public or synthetic examples. Never disclose recovery
phrases, private keys or sensitive wallet information.

For potential security vulnerabilities, follow the
[security policy](../SECURITY.md) instead of opening a public issue.

## Additional information

- [Privacy](PRIVACY.md)
- [Architecture](ARCHITECTURE.md)
- [Security policy](../SECURITY.md)
- [Official Helyx Names website](https://helyxnames.helyxlab.workers.dev)
