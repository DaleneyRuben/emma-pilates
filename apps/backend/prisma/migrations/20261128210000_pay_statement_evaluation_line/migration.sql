-- Owner's approval, 2026-11-28 («SI», to «¿Apruebas el diseño de pagos y su
-- migración?»): a Nutritionist's monthly Pay Statement has one line per
-- Evaluation. Expand only; on its own because a new enum value cannot be used
-- in the transaction that adds it.
ALTER TYPE "back_office"."PayStatementLineKind" ADD VALUE 'evaluation';
