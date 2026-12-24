# Let an invitation made before the opening wait for the host's Plan

Status: accepted (owner, 2026-12-23; the host's class, 2026-12-24). It extends the Guest Pass of [ADR-0009](./0009-invite-a-friend-replaces-referral-credit.md) and replaces the rule of 26 November, which counted only a paid Plan in force.

With [ADR-0018](./0018-start-presale-plans-on-the-opening-day.md) every Plan sold in the presale starts later, so under the old rule no Client could invite anyone until the studio opened.

- **The host has a paid Plan that starts later when her friend verifies her email:** the invitation counts. The friend's free class opens on the first day of that Plan, not before, and lasts its 30 days from there.
- **That Plan is voided before it starts:** the friend gets no class.
- **The friend buys first**, also at reception before she activates her account: she gets no free class. An Evaluation she pays is no Plan and takes nothing from her; a single class does, as before.
- **The host has no paid Plan when her friend registers:** the friend gets no free class, and paying later does not bring it back.

The limits of the free class stay. A host gives one a month, counted by the month the friend registered (Studio Settings hold the number), the first to register holds the month, and a Guest Pass never takes the last place of a class. A friend who has bought holds none.

## The host's class

A Client shares her code with as many friends as she wants. **She wins one class for every new friend who uses it and buys her first Plan, with a free class or without one** (owner, 2026-12-24). It replaces the rule of the day before, which gave it only for the friends within the month's number and only to a host with a paid Plan on certain days.

- The friend has activated her account and has a Plan sale that stands, by the same definition as the Gift Class and the founder's place: a single class and an Evaluation are no Plan.
- The order does not matter: the code (the desk may add it after the sale), the account or the sale may come last.
- Once for each friend, with no top for the host.
- It lands on the host's Plan in force, on her paid one yet to start, or waits for her next one.
- Voiding the friend's sale takes it back if it is unspent. Voiding the host's Plan that holds it moves it to her next one, also when it only held a class still ahead; one she took stays used.

## How it is held

Nothing is stored for a friend who waits: who waits is read from the host's paid Plans, the friends registered with her code and the passes already opened (`waiting-invitation-decision.ts`). An hourly job opens each pass on the day (`open-waiting-guest-passes.ts`), so it can come up to an hour after midnight. A pass opened that way keeps the friend's registration as its creation time, because the monthly limit reads it.

A pass with a future start was the other option. It would have been a next Plan of the friend's, and would have stopped her from buying one.

A friend with no Guest Pass has nothing to hold the host's reward, so it is found through the audit record of the sale that won it. A friend whose class waited and whose sale is voided waits again.

When the sale cannot give the class yet, an hourly job does (`reward-hosts-without-pass.ts`): it reads who won one (`won-reward.ts`) and who has none yet, so it does not matter what came last or if two things happened at once. A class owed to the host's next Plan, or given back by a void, is given by the same job, up to an hour after she pays for it. One held by a Guest Pass is collected by that sale.

## Consequences

- A code the desk moves from one host to another after the class was given leaves it with the first, also when a void of her Plan gives it back: it is once for each friend. The class given back is read from the one the void removed. A void of the friend's own Plan ends that claim: her next Plan wins a class for whoever's code she has then.
- A friend who closes her account later takes nothing from the host.
- The lists of who invited whom (the host's referrals and the desk's) add the friends whose code came from the desk: a Client it invited, or one whose code it added or corrected. They are read from what stands (`listed-referrals.ts`), because a Referral is written once, at registration in the app, and never changes: from the code she has now, from the host who gave her the free class she has, and from the host whose Plan received a class for her purchase (one only owed goes with the code). So a friend whom the desk moved to another host is in both lists when the first one is in her Referral or won the class, and only the host who won it shows it.
- A host whose transfer is still to be confirmed has not paid yet, so a friend who registers in between gets no free class.
