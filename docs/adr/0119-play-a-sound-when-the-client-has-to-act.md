# Play a sound when the Client has to act

Status: accepted (owner, 2026-12-26). It applies the rule of [ADR-0070](./0070-use-sound-only-for-actionable-notifications.md) to three notices that were silent against it.

ADR-0070 gives a sound to what requires timely action. Three notices ask the Client to do something and arrived without one: her Payment was observed and she has to send another receipt, that new receipt was rejected, and the studio needs her to choose another time for her Evaluation.

## Decision

- **`payment_observed`, `payment_regularization_rejected` and `evaluation_reschedule_required` play the standard sound.** On Android they move from the `updates` channel to `actionable`, with high priority.
- Their texts and their lock-screen copy do not change.
- Every other notice stays as it was.

## Consequences

The sound is chosen on the server, so phones that already have the app hear it as soon as the API is released, with no new version of the app.
