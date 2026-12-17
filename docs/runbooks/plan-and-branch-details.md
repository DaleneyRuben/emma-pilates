# Set plan recommendations, plan badges, and branch contact details by SQL (fallback)

**Use the admin web first.** Since PR #458 (AFT-055, owner 2026-12-17) an
Administrator sets all four details in the current admin web:

- **Ajustes › Planes › a Plan:** «Etiqueta (opcional)» and «Clases recomendadas
  por semana (opcional)» (boards `RW-ajustes-plan-editar-recomendacion` and
  `RW-ajustes-plan-etiqueta-repetida`). The list shows the tag beside the name
  and a «Recomendado» column.
- **Ajustes › Sucursales › a Branch:** «Link de Google Maps» and the WhatsApp
  numbers, each with an optional label, up to five, in the order shown (boards
  `RW-ajustes-sucursal-editar-contacto` and `RW-ajustes-sucursal-dos-numeros`).
  Saving a changed list archives the old numbers; nothing is deleted.

Saving a Plan or a Branch there now sends these details as the form shows them.
The queries below are only a fallback: when the admin web cannot be reached, or
to fix many rows at once. They follow the same rules the web and the API check
([booking ADR-0016](../../booking/docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md)).

Run them in `psql` against the database you mean to change, one block at a
time. Each block runs in a transaction and ends with a `SELECT` that shows the
result. Replace only the quoted values. Each block is safe to run again.

A Plan is found by its exact name (as in Planes) among the visible Plans; for a
hidden Plan, write `hidden_at IS NOT NULL` instead and check the `SELECT` shows
one row before `COMMIT`. A Branch is found by its exact name among the Branches
not archived.

## 1. A Plan's recommended weekly classes

A whole number from 1 to 7, or `NULL` for none. The apps show it as advice
(«Recomendado: 3 clases por semana»); nothing enforces it.

```sql
BEGIN;
UPDATE booking.plans
SET recommended_weekly_classes = 3,   -- or NULL
    updated_at = now()
WHERE name = 'Trimestral 24 clases' AND hidden_at IS NULL;
SELECT name, recommended_weekly_classes FROM booking.plans
WHERE name = 'Trimestral 24 clases' AND hidden_at IS NULL;
COMMIT;
```

## 2. A Plan's badge

At most 20 characters, with no spaces at either end, or `NULL` for none. The
owner recommends one badge per vigencia (30, 60 or 90 days); the database does
not enforce it.

```sql
BEGIN;
UPDATE booking.plans
SET badge = 'Mejor precio',   -- or NULL
    updated_at = now()
WHERE name = 'Trimestral 36 clases' AND hidden_at IS NULL;
SELECT name, duration_days, badge FROM booking.plans
WHERE badge IS NOT NULL AND hidden_at IS NULL ORDER BY duration_days, display_order;
COMMIT;
```

## 3. A Branch's Google Maps link

It must start with `https://` (500 characters at most), or be `NULL` to hide
«Cómo llegar».

```sql
BEGIN;
UPDATE booking.branches
SET maps_url = 'https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7?g_st=ic',   -- or NULL
    updated_at = now()
WHERE name = 'Achumani' AND archived_at IS NULL;
SELECT name, maps_url FROM booking.branches
WHERE name = 'Achumani' AND archived_at IS NULL;
COMMIT;
```

## 4. A Branch's WhatsApp numbers

Numbers are in E.164 with no spaces (`+59169041516`), each with an optional
label of at most 40 characters (`NULL` for none). The app shows them in
`display_order`. Numbers are never deleted: replacing the list archives the
live ones and adds the new ones. Add one row per number to the `VALUES` list,
in the order the app should show them. An empty list needs the archive step
alone.

```sql
BEGIN;
UPDATE booking.branch_whatsapp_numbers w
SET archived_at = now(), updated_at = now()
FROM booking.branches b
WHERE w.branch_id = b.id AND w.archived_at IS NULL
  AND b.name = 'Achumani' AND b.archived_at IS NULL;

INSERT INTO booking.branch_whatsapp_numbers
  (id, branch_id, phone, label, display_order, created_at, updated_at)
SELECT gen_random_uuid(), b.id, n.phone, n.label, n.display_order, now(), now()
FROM booking.branches b
CROSS JOIN (VALUES
  ('+59169041516', NULL::text, 0)
  -- , ('+59170000002', 'Recepción', 1)
) AS n (phone, label, display_order)
WHERE b.name = 'Achumani' AND b.archived_at IS NULL;

SELECT w.phone, w.label, w.display_order
FROM booking.branch_whatsapp_numbers w
JOIN booking.branches b ON b.id = w.branch_id
WHERE b.name = 'Achumani' AND b.archived_at IS NULL AND w.archived_at IS NULL
ORDER BY w.display_order;
COMMIT;
```

## Achumani, once after the release

The owner's «El estudio» details for Achumani: run after the migration
`20261205120000_usability_plan_branch_welcome` is applied. It only adds the
number when the Branch has none, so it is safe to run again. The Android test
studio seeds the same values itself.

```sql
BEGIN;
UPDATE booking.branches
SET address = 'Av. García Lanza esq. calle 9, N.º 80, frente a Farmacorp',
    maps_url = 'https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7?g_st=ic',
    updated_at = now()
WHERE name = 'Achumani' AND archived_at IS NULL;

INSERT INTO booking.branch_whatsapp_numbers
  (id, branch_id, phone, label, display_order, created_at, updated_at)
SELECT gen_random_uuid(), b.id, '+59169041516', NULL, 0, now(), now()
FROM booking.branches b
WHERE b.name = 'Achumani' AND b.archived_at IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM booking.branch_whatsapp_numbers w
    WHERE w.branch_id = b.id AND w.archived_at IS NULL
  );

SELECT b.name, b.address, b.maps_url, w.phone, w.label
FROM booking.branches b
LEFT JOIN booking.branch_whatsapp_numbers w
  ON w.branch_id = b.id AND w.archived_at IS NULL
WHERE b.name = 'Achumani' AND b.archived_at IS NULL;
COMMIT;
```

A value the database refuses (a recommendation of 8, a 21-character badge, an
`http://` link, a number without `+`) stops the block with a check-constraint
error, and nothing changes.
