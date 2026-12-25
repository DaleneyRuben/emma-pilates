# Play a sound when a payment is confirmed

Status: accepted (owner, 2026-12-25). It changes one choice of [ADR-0070](./0070-use-sound-only-for-actionable-notifications.md). Everything else in ADR-0070 stands.

ADR-0070 delivers routine confirmations silently, and «Pago confirmado» was one of them. In the owner's iPhone test of 1.7.0 it arrived without a sound. A Client who sent her receipt is waiting for that answer: until it comes she cannot book.

## Decision

- **`payment_confirmed` plays the standard sound**, as `payment_rejected` already did. On Android it moves from the `updates` channel to `actionable`.
- Its text does not change. It names no amount (ADR-0025).
- The other routine confirmations stay silent.

## Consequences

The sound is chosen on the server, so phones that already have the app hear it as soon as the API is released, with no new version of the app.
