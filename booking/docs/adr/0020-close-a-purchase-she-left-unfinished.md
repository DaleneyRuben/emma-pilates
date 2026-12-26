# Close a purchase she left unfinished

Status: accepted (2026-12-23)

A Client who chooses a Plan in the app has 24 hours to send her receipt. If she comes to the studio meanwhile, her open Purchase Intent stops reception from charging her, and nobody could see who had stopped halfway.

**Reception, the Coordinator and the Administrator may close an open purchase.** At the desk, closing does what the deadline does, in the same shared function: the Purchase Intent becomes `EXPIRED`, its founder place is free, and its photo is scheduled for deletion.

- A purchase whose receipt was sent is a Payment in review. It is refused with `purchase_intent_not_open`, also when the receipt and the closing arrive together: both are sale transactions ([ADR-0117](../../../docs/adr/0117-write-sales-one-after-another-behind-the-founder-lock.md)), so one goes first.
- Closing one that already ended answers as a success and changes nothing. A founder place is released only when it still names this purchase.
- No new state: `expired_at` before `expires_at` means that someone closed it. The audit record `purchase_intent.closed` says who, and is the only proof of it: the expiry job may also run a little late.

**The Client closes her own, to choose another Plan.** Her new purchase has its own 24 hours. Her founder place goes with it when she chooses the new Plan before the deadline of the first purchase; what never extends is the time to change, so a chain of changes holds a place for 48 hours at most. If she changes again after that first deadline the place is freed, and she asks for one like anybody. While she chooses, the kept place names the first purchase it was reserved for (the first one since `since`, which never moves) and counts as taken, so she holds one place at most and there are never more than the configured number. When its deadline passes the place is nobody's, whether or not a job has run: `lapsedHold` decides it in every quote. Reception may sell with a kept place; the QR shows it until its own deadline, not for 15 minutes.

**An ended purchase is never opened again.** Her app says that its time is over and offers WhatsApp. If she had paid, reception registers the payment by hand. A Payment names the purchase it came from (`purchaseIntentId`), so an old notice opens its result instead.

**The photo she chose stays on her phone until she sends it.** It is deleted when she sends or removes it, closes the purchase, the purchase ends, or she signs out. Removing it does not take back what already reached the server: the purchase still says that she added a photo, because she may have paid.

**One reminder, four hours before the deadline.** When that is at night (20:45 to 09:00, Bolivia; nothing is sent from 21:00), it goes at 20:00 the evening before. It is not sent to a Client the team already contacted, nor once the receipt was sent. Nor while a health pause of hers is in force (owner, 2026-12-24): nobody writes to her then, and one that ends before the deadline lets it through. It never says that she paid.

**«Compras sin terminar» is for the Administrator and the Coordinator.** Both see the amount of each purchase, and no total. For the Coordinator it is an exception to [ADR-0102](../../../docs/adr/0102-coordinator-role-without-money.md) (owner, 2026-12-23): the price of an unfinished purchase is the public price of a Plan. Reception does not see the list. Each Client appears once, with her newest purchase, while it is open and for three days after its deadline. She leaves the list when she sends the receipt, buys again, is charged for a Plan, is paused for her health ([ADR-0017](./0017-pause-a-plan-for-health.md)), someone marks her as contacted, or someone closes the purchase. The mark keeps who and when, and can be undone. For seven days from the mark she is not in «Seguimiento» either, so nobody writes to her twice; then she appears there if she still belongs (owner, 2026-12-23). «Primera clase» and «Por vencer» do not change, and closing a purchase without the mark hides nobody.

- The people who added a photo come first: they may have paid.
- One who added a photo may be written to at once. One who did not may be written to only after her deadline.

## Rejected

- **Closing it by itself when reception charges.** She may have paid by transfer already; the photo warning needs a person to read it.
- **A `CLOSED` state.** Installed apps do not know it, and the two dates already say it.
