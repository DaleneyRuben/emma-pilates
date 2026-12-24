# Let an invitation keep the number of friends a month it was made under

Status: accepted (owner, 2026-12-24, for 1.7.0). It extends [ADR-0021](./0021-an-invitation-waits-for-the-hosts-plan.md).

A host invites one friend a calendar month. The second friend of the month was still told she would get a free class, and only found out on her Inicio. The owner decided two things: nobody is promised a class the host cannot give, and the Administrator changes the number (1 to 10) in Studio Settings to run a promotion.

- **One count.** `readMonthlyInvites` counts the month: the Guest Passes of the friends who registered in it, and the invitations that count without one (ADR-0021). What opens a pass when a friend verifies her email, what the host reads in her referrals and what the invite page promises all use it. The hourly job opens the classes that waited, which `decideWaitingInvitations` had already counted. The public code lookup still says nothing about Plans or invitations.
- **The number at that moment.** Each invitation is measured against the number in force when it began to count, usually when the friend verified her email. Lowering it takes back no class given or promised; if the month already has as many, it has none left. Raising it lets the host invite more friends from then on, and gives nothing to a friend who had already registered without a class.
- **The friend is told why.** A friend with no Plan ever, whose host had a paid Plan and no invitation left that month, reads the reason in a new field. It is worked out like the rest, so a later change of the host's Plan can take the reason away. `inactiveInvite` keeps its only meaning, a host without a paid Plan, for the apps on 1.6.0.

Nothing new is stored. Who waits is worked out from history every hour, so a single current number would have changed the past with each edit: the friends of a lower number would have lost their class, and those of a higher one would have received it. Every version of the Studio Settings is kept with its date ([ADR-0101](../../../docs/adr/0101-keep-studio-rules-in-studio-settings.md)), and that is enough to know the number of any day.
