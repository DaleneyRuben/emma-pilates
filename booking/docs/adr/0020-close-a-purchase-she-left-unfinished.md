# Close a purchase she left unfinished

Status: accepted (2026-12-23)

A Client who chooses a Plan in the app has 24 hours to send her receipt. If she comes to the studio meanwhile, her open Purchase Intent stops reception from charging her, and nobody could see who had stopped halfway.

**Reception, the Coordinator and the Administrator may close an open purchase.** Closing does what the deadline does, in the same shared function: the Purchase Intent becomes `EXPIRED`, its founder place is free, and its photo is scheduled for deletion.

- A purchase whose receipt was sent is a Payment in review. It is refused with `purchase_intent_not_open`, also when the receipt and the closing arrive together: both are sale transactions ([ADR-0117](../../../docs/adr/0117-write-sales-one-after-another-behind-the-founder-lock.md)), so one goes first.
- Closing one that already ended answers as a success and changes nothing. A founder place is released only when it still names this purchase.
- No new state: `expired_at` before `expires_at` means that someone closed it. The audit record `purchase_intent.closed` says who.

**«Compras sin terminar» is for the Administrator and the Coordinator.** The Coordinator never receives the amount ([ADR-0102](../../../docs/adr/0102-coordinator-role-without-money.md)). Each Client appears once, with her newest purchase, while it is open and for three days after its deadline. She leaves the list when she sends the receipt, buys again, is charged for a Plan, is paused for her health ([ADR-0017](./0017-pause-a-plan-for-health.md)), or someone closes the purchase.

- The people who added a photo come first: they may have paid.
- One who added a photo may be written to at once. One who did not may be written to only after her deadline.

## Rejected

- **Closing it by itself when reception charges.** She may have paid by transfer already; the photo warning needs a person to read it.
- **A `CLOSED` state.** Installed apps do not know it, and the two dates already say it.
