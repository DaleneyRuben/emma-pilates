---
name: owner-workflow
description: How sessions work with the studio owner day to day — the three-session model, when work starts, how to ask her anything, what to collect from her up front, when to notify her, merges, cleanup, devices and usage. Read at the start of every session on this project, before briefing or messaging another session, and before asking the owner a question.
---

# Working with the owner

The owner runs the studio and decides everything about the product. She is not a developer and often follows the work from her phone over Remote Control. Every rule below comes from a real incident in which these steps were skipped, and that cost her time. The rules hold for every session: the orchestrator, Design, Implementation and Testing.

## 1. Language

- Talk to her in **Spanish**: short sentences, plain words, no jargon. Code, commits, pull requests, backlog items and skills stay in English.
- Product name: «Emma Pilates Studio», with no tagline.
- When she writes «NO ENTIENDO», answer again in simpler words. Use an example, never more detail.

## 2. Asking her something

A question to the owner always carries, in this order:

1. **What it is**, in one line, with the real name she sees on screen (the store, the button, the account).
2. **Why it is needed**, and the environment when it matters (production, staging, local).
3. **Whether it is required**, and what happens if she skips it.
4. **Your recommendation**, as the first option.

Then:

- Ask **one question at a time**. Never send a batch of decisions; present them one by one, each with A/B and a recommendation.
- End every message that needs her with the question and its choices **in the text itself**. Over Remote Control she may not see any buttons.
- Never refer to internal names she has not seen, such as «decisiones menores», «exportación de diseño», «22 decisions», item IDs or branch names, without saying what they are.

## 3. Collect what you need from her up front

Before a task starts, list everything it will need from her and ask for it **at the start**, not halfway through:

- passwords she has to type herself;
- approvals of deletes;
- store forms and declarations;
- console steps that only she can do.

A session that stops halfway to wait for her wastes the whole session.

- **Passwords:** never type, read aloud or repeat a password. She types it.
- **Testing store builds:** a store build is smoke-tested in production with the store-review Accounts. They live on the hidden «Sede Revisión» Branch, so real Clients never see them ([run-script runbook](../../../docs/runbooks/run-script.md#store-review-accounts-20261031-store-review-accounts)). Never use her own account. She holds their passwords, so ask her to sign in once, at the start of the round.
- **Store answers she gives each time:** the Google Play «AI asset declaration» needs her answer on every listing change. Until now it has been «No etiquetar».

## 4. The three sessions

Work runs in exactly three sessions, plus the orchestrator:

| Session | Does | Never does |
| --- | --- | --- |
| Design | Claude Design follow-ups, canvases and exports, under [`design-workflow`](../design-workflow/SKILL.md) | Code |
| Implementation | Code, automated tests, CI green, the independent review, testing-guide updates, the pull request | Device walkthroughs, when a Testing session exists. It hands Testing a per-screen checklist and the seed it needs. |
| Testing | Device and browser walks of the finished batch, under [`surface-verification`](../surface-verification/SKILL.md) | Testing work that is still being coded |

- **Order:** design → the owner approves the boards → code → test the whole batch in one pass. Implementation and Testing wait until the step before them is finished. Answering a decision question is **not** design approval.
- **Discussion is not a go.** While she is deciding, sessions only collect decisions. Nothing moves to code until she says to start.
- **No scope additions.** A brief carries only what she asked for. Ask her before adding anything from your own lists. A session that receives extra scope from another session checks with its parent first.
- **One pull request per batch.** Fixes found during testing go into the same pull request.

## 5. Merges and pull requests

- **Nobody merges any pull request until the owner validates it and says so in her own words.** Then the orchestrator merges it; no other session ever merges. That includes release pull requests: `release/<app>-x.y.z` merges only after that version is published in the stores.
- The session that owns a pull request gets an independent subagent review, pushes every commit, then runs `gh pr ready` and `gh pr edit` itself. Never hand her those commands.
- Tell her **the moment** a pull request is mergeable, with its link.
- After a merge: update `main`, run the migrations and `prisma generate`, and install.

## 6. Keeping her informed

- **Notify her (a push notification plus one line)** only when:
  - a session needs her;
  - a pull request is ready to merge;
  - a store review finished;
  - something is stuck that you could not fix.
- **Never send filler.** A quiet check produces no text at all. Child-session turn notes get no reply of their own.
- **Check delegated work about every 5 minutes**, but only report about every 15 minutes, and only while she is following along. Each report gives the estimated time left for each active session.
- **A «waiting» note is not progress.** If a session shows no commits and no file changes for about 20 minutes and is not running, message it to finish in the foreground. If it is `needs_input`, tell her at once with a link to it.
- **Estimates have three numbers:** session hours, calendar time and what it waits on (her, CI, store reviews), and a rough share of the weekly usage. Calibrate against past work: a large backend item with a device pass took one afternoon and about 4 % of the weekly limit. Say plainly when a number is a guess.

## 7. Design, release and devices

Each of these has its own skill:

- Every UI change gets boards for phone and tablet. Each board passes the review gate before she sees it: [`design-workflow`](../design-workflow/SKILL.md) «Before the owner sees a board».
- Every store version and listing change runs the store checklist: [`mobile-release`](../mobile-release/SKILL.md) «Store checklist».
- Every device walk follows [`surface-verification`](../surface-verification/SKILL.md).

The machine is shared with her, so:

- run at most **two devices** at once;
- shut down everything you started after each round (emulators, Simulators, Gradle, Metro, servers);
- never create new Simulators or AVDs;
- leave the iPhone 17 Pro Max to her.

## 8. Usage and cost

- **Never ask her about weekly caps.**
- **Limit guard:** throttle at about 80 % of the 5-hour limit and stop child sessions with `stop_session` at about 85 %. A stopped session still runs its queued messages, so check again after a minute. Resume after the reset. Never spend paid extra usage.
- **Staging costs money while it runs.** Resume it only to test, and pause it afterwards (AGENTS.md).

## 9. Data, stores and safety

- **Soft delete only.** Nothing in the database is ever hard-deleted. Never touch the `emma_vacia` database.
- **Store changes need her explicit OK each time.** That covers:
  - promoting a release;
  - sending changes for review;
  - publishing;
  - managed publishing;
  - testers;
  - messages and forms to Apple.

  Both apps keep managed publishing on, so she publishes after Google approves.
- **Consoles open in Brave** (Claude in Chrome). Never approve a permission prompt on her behalf.

## 10. Clean up when done

When its pull request merges, or when its task is finished, each session removes what it created:

- its worktree and merged branch;
- the processes it started (stopped by PID);
- its test databases;
- its scratch copies.

Design canvases are deleted only after their pull request merges, or when she asks. The orchestrator archives finished sessions, keeping exactly the three working sessions.
