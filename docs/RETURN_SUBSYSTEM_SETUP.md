# SILVER-ERP – Return Merchandising, Stock Return, and Damaged Goods Management

Subsystem of **SILVER-ERP: An Integrated Enterprise Resource Planning Information System for Fine Silver Everyday Grocery**.

## Setup
1. `npm install`
2. Start MySQL (Laragon/XAMPP). Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASS` in `.env` (see `.env.example`).
3. `npm run migrate` (creates the database/tables, never drops data)
4. `npm run seed` (creates `admin@silver.com / admin123` and `staff@silver.com / staff123`)
5. `npm start` → http://localhost:3000

> The old `returns` table from the previous version is no longer used. New tables: `return_transactions`, `return_items`, `return_approvals`, `erp_integration_events`.

## Roles
| Role | Access |
|---|---|
| admin | everything, approve / reject / complete, send integration events, manage user roles |
| staff | create and view returns, reports, damaged goods |
| visitors | main SILVER-ERP page only (new registrations start here) |

## Flow
`PENDING` → admin `APPROVED` or `REJECTED` → after the real work is done, `COMPLETED`.
Approving queues events for the other subsystems (table `erp_integration_events`).

## Connecting the other 5 subsystems
| Subsystem | Events it receives from Returns |
|---|---|
| SILVERCHECKOUT (POS) | `CUSTOMER_RETURN_APPROVED` – verify receipt, refund/replace |
| Human Resource | `RETURN_ACTION_LOGGED` – who requested / approved |
| Fleet Logistics | `SUPPLIER_RETURN_PICKUP`, `RETURNED_GOODS_TRANSFER` |
| Finance and Operations | `REFUND_APPROVED`, `SUPPLIER_CREDIT_EXPECTED`, `INVENTORY_WRITE_OFF` |
| Customer Feedback | `CUSTOMER_RETURN_CASE` – follow-up with the customer |

Two ways to connect (use either):

**1. Pull** – the other subsystem calls this one. Every request needs header `x-api-key` (default `silver-erp-dev-key`, change with `SILVER_API_KEY`).
- `GET  /api/integration/events?target=FINANCE&status=PENDING`
- `POST /api/integration/events/:id/ack`  (mark as received)
- `GET  /api/returns?status=APPROVED` and `GET /api/returns/:code`
- `POST /api/returns` – e.g. POS sends a customer return request (header `x-source-system: SILVERCHECKOUT`), saved as PENDING

**2. Push** – set the URL of each subsystem, then press *Send pending events now* in **ERP Integration**:
`SILVERCHECKOUT_URL`, `HR_URL`, `FLEET_URL`, `FINANCE_URL`, `FEEDBACK_URL` (example: `FINANCE_URL=http://localhost:4005`).
Returns sends `POST {URL}/api/integration/returns` with `{ eventId, eventType, payload }`. An event becomes `SENT` only if the other subsystem answers 2xx; otherwise `FAILED` and it is retried.

Tip: if all six subsystems use the same MySQL database name, they can also read `return_transactions` / `erp_integration_events` directly.

## Notes
- Set `SESSION_SECRET` and change the default DB password / API key before real use.
- The other subsystems were not part of the uploaded project, so live communication with them was not tested; the API and push worker follow the contract above.
