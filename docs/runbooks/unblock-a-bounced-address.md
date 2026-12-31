# Runbook: let email reach a bounced address again

Use this when a Client's file says «El correo rebotó» and the address does work
again (a full mailbox that was emptied, a domain that came back). No screen does
it, by the owner's decision of 2026-12-31 (audit V09-6): Resend keeps its own
list, and only a full-access key can change it, which the server must not hold.

**Try first:** another address is the normal way out. An active Client changes
hers in her app (Perfil, **Editar**). The Staff app corrects the address of one
the studio invited who never activated (**Cambiar correo**), and one who
registered herself corrects it on «Revisa tu correo» in her app. Come here only when she cannot,
for example because she is signed out and forgot her password, so the recovery
email would go to the blocked address.

Never do this for an address that **complained** (marked an email as unwanted):
she asked for no more email.

Two lists block the address, and both must let it go: Resend's, and the
application's in `system.email_suppressions`
([ADR-0094](../adr/0094-use-resend-for-transactional-email.md)). Do them in this
order, so nothing is sent while Resend would still refuse it.

## 1. Make sure the address works

Ask the Client to receive an email there from someone else. If it still
bounces, the next email blocks it again, and bounces hurt the domain's
reputation.

## 2. Resend's list

In the Resend dashboard of that environment's account: **Emails → Suppressions**,
search the address, check that its origin is a **bounce**, note the date and
time, open its menu and choose **Remove email address**. It applies to every
domain of the account.

## 3. The application's list

It keeps no address, only a digest, so find the row by the time of the bounce:
the one Resend shows, and the day in the Client's file on the admin web. Against
that environment's database, as its operator:

```sql
SELECT id, reason, provider_event_id, provider_occurred_at
FROM system.email_suppressions
WHERE resolved_at IS NULL AND reason = 'hard_bounce'
ORDER BY provider_occurred_at DESC;
```

If two bounces are too close to tell apart, compare `provider_event_id` with the
id of the `email.bounced` event under **Resend → Webhooks**. Do not guess.

Then resolve that one row, never delete it (ADR-0031). Put the row's `id`, and
the email of the Administrator who asked for it:

```sql
BEGIN;
UPDATE system.email_suppressions
SET resolved_at = now(),
    resolution_reason = 'address_works_again',
    resolved_by_account_id = (
      SELECT id FROM system.accounts
      WHERE email = '<administrator email>' AND deleted_at IS NULL
    )
WHERE id = '<suppression id>'
  AND reason = 'hard_bounce' AND resolved_at IS NULL;
-- «UPDATE 1», or ROLLBACK.
COMMIT;
```

## 4. Check

Reload the Client's file: «El correo rebotó» is gone. Ask her to request an
email (**¿Olvidaste tu contraseña?**) and see it delivered in Resend. Emails
refused while she was blocked are not sent again.
