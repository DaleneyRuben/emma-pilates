# Charge the price she was shown, or ask again

Status: accepted (owner, 2026-12-23)

The server priced a sale by itself and recorded it, whatever the screen said. When the last discounted place went to someone else in between, the Client saw Bs 247 and was charged Bs 290.

**The amount travels with the sale.** A purchase, a cash sale and a QR sale at the desk may send `expectedAmountCentavos`. If it no longer holds the server creates nothing and answers `409 price_changed` with the new amount, the list price and the reason. The app shows «El precio cambió» and sends the sale again only if she accepts.

- The reasons are `founder_places_gone`, `founder_gap` (the chosen Start Date costs her the discount) and `price_updated`.
- A **lower** price asks again at the desk, where reception has already said an amount. In the Client app it is charged without asking, since the next screen shows it before she transfers.
- An app that sends no amount is charged as before.
- The amount is not part of the stored request: a retry of a sale already recorded is that sale.

**The QR holds the price for 15 minutes.** Reception asks for the price when the QR is about to be shown (`POST assistant/clients/{id}/qr-hold`), and from then on the Client's discounted place counts as taken ([ADR-0008](./0008-founder-membership.md)). It is a reserved founder place that names no Purchase Intent and no Payment; the sale takes it over.

- Showing the QR again keeps the same place and the same end.
- Going back, choosing cash, changing the Plan or finishing the sale releases it. The 15 minutes cover a lost connection.
- No job frees it: every sale and every price list ignores a hold whose time is up, and the next sale clears the row.
- After that the sale is priced like any other. If the place is still free she keeps her price; if not, «El precio cambió» asks.

Rejected: a new table for holds. The place would be counted in two tables under two locks, and the limit of 40 depends on counting it once.

## Consequences

- Each hold uses a founder number, as an abandoned purchase already did. Numbers are unique and never reused, so they may pass 40 while the places do not.
