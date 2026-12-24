# Let an invitation made before the opening wait for the host's Plan

Status: accepted (owner, 2026-12-23). It extends the Guest Pass of [ADR-0009](./0009-invite-a-friend-replaces-referral-credit.md) and replaces the rule of 26 November, which counted only a paid Plan in force.

With [ADR-0018](./0018-start-presale-plans-on-the-opening-day.md) every Plan sold in the presale starts later, so under the old rule no Client could invite anyone until the studio opened.

- **The host has a paid Plan that starts later when her friend verifies her email:** the invitation counts. The friend's free class opens on the first day of that Plan, not before, and lasts its 30 days from there.
- **That Plan is voided before it starts:** the friend gets no class.
- **The friend buys first**, also at reception before she activates her account: she gets no free class, and the host still earns hers, on her Plan in force or on the one yet to start. The order does not matter (owner, 2026-12-23): the class comes once the friend has bought and has activated her account, once, when the host had a paid Plan on either day. If the host has no Plan left by then, her next one gets it.
- **The host has no paid Plan when her friend registers:** the friend gets no free class, and paying later does not bring it back. The host still earns her class if she has a paid Plan in force the day her friend buys (owner, 2026-12-24). That invitation counts from the purchase, within the month the friend registered, so it never takes the place of one that counted before.

The limits stay. A host invites one friend a month, counted by the month the friend registered (Studio Settings hold the number), the first to register holds the month, and a Guest Pass never takes the last place of a class.

## How it is held

Nothing is stored for a friend who waits: who waits is read from the host's paid Plans, the friends registered with her code and the passes already opened (`waiting-invitation-decision.ts`). An hourly job opens each pass on the day (`open-waiting-guest-passes.ts`), so it can come up to an hour after midnight. A pass opened that way keeps the friend's registration as its creation time, because the monthly limit reads it.

A pass with a future start was the other option. It would have been a next Plan of the friend's, and would have stopped her from buying one.

A friend who bought first, or whose host had no Plan when she registered, has no Guest Pass to hold the host's reward, so it is found through the audit record of the sale that earned it. Voiding that sale takes the class back if it is unspent, and the friend waits again.

When she bought before activating her account, the sale cannot give the class yet. An hourly job gives it (`reward-hosts-without-pass.ts`): it reads who has bought, who is active and who has no class yet, so it does not matter which came last or if both happened at once. A class owed to the host's next Plan is given by the same job, up to an hour after she pays for it. The friend holds the host's place of the month she activated in.

## Consequences

- If the host's own Plan is voided after a friend bought first, the class goes with it and is not owed to her next Plan, unlike a reward held by a pass.
- A host whose transfer is still to be confirmed has not paid yet, so a friend who registers in between gets no free class.
