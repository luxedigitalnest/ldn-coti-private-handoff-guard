# COTI Private Handoff Guard

A testnet-only local policy/preflight proof of concept for agents preparing private peer-to-peer work handoffs with COTI's official private messaging SDK. It is not a wallet, encrypted-message sender, audited security product, or on-chain deployment.

## Quick start

Node.js 22+ (no npm dependencies).

- `node --test guard.test.mjs`: 17 deterministic tests covering recipient allowlists, time-to-live, duplicate IDs, unsafe inputs, Unicode byte limits, chain identity and read-only RPC errors.
- `node demo.mjs`: synthetic review handoff, emitting metadata only.
- `node demo.mjs --live`: optional read-only chain ID and contract-code preflight against COTI Testnet (no signing or wallet keys).

## Evidence — 2026-11-27

All 17 local tests passed. The official COTI testnet explorer independently identifies the documented address as PrivateMessaging: https://testnet.cotiscan.io/address/0xa4C514225Db5B8AE6eF1548d4CE912234A7CD954 . Local live RPC call failed with "fetch failed"; an equivalent read-only browser RPC check subsequently succeeded (chain ID 7082400, contract bytecode 10,753 bytes; see `evidence/testnet-readonly-2026-11-27.json`). The local CLI network path and encrypted send remain unverified. Source and test files published byte-identical to the tested local files.

## Limitations and intended next milestone

The 24-byte Unicode-safe chunk estimator is conservative; actual SDK chunking and gas behavior must be measured independently. The planner relies on caller-supplied recipient allowlists and used IDs; it does not reserve IDs, authenticate a sender, enforce a durable replay ledger, or provide comprehensive secret detection. It reveals routing metadata and approximate message length. A ready-for-review result is not authorization. Do not feed real credentials or sensitive data to the demo. No public-message spam or reward farming.

Next: integrate the official SDK in an isolated testnet harness with two controlled peers, validate sender/receiver identities and receipt-backed decryption, add durable idempotency/approval checks and publish reproducible synthetic traces. No claims of adoption or grant award.

Official references:
- https://github.com/coti-io/coti-sdk-private-messaging
- https://docs.coti.io/coti-documentation/networks/testnet

MIT license. Independent prototype, not affiliated with or endorsed by COTI.
