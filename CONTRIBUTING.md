# Contributing

## Before you push

```bash
composer check    # Pint, PHPStan level 8, tests (PostgreSQL database natanem_test)
npm run lint      # ESLint
npm run build
```

CI runs the same commands. A merge to `main` deploys, so `main` must always be green.
`composer fix` formats the PHP code.

## Where code goes

| Kind of code | Place |
|---|---|
| Validation | a Form Request in `app/Http/Requests`; `payload()` returns typed data for the service |
| Who may do it | `role:` middleware on the route; per-document rules in `app/Policies` |
| Workflow (more than one write) | a service in `app/Services`, in one transaction, locking the document it changes |
| Journal entries | `app/Services/Ledger/Postings`, called in the same transaction as the status change |
| Stock changes | `InventoryService` only |
| Document numbers | `DocumentNumbers` only |
| Status values | an enum in `app/Enums`, cast on the model |
| Controllers | coordinate only: request in, service call, response out |

## Rules

- **Administrators get no exemption.** There is no `Gate::before`; each policy names its roles, and
  nobody approves their own request. Approver roles and limits are in `config/approvals.php`.
- **Posted journal entries are never edited.** Reverse them.
- **Uploaded business files are private.** Use `PrivateFiles`, serve them through a route that checks
  the role, and allow-list the file types.
- **Eloquent strict mode is on outside production.** Eager-load relations; N+1 queries, unknown
  attributes and non-fillable fields fail the tests.
- **Do not catch `Exception` to show a generic message.** Let it reach the handler. For something that
  must not block the action (an email), use `rescue()`, after commit.
- **Business refusals** throw `ApprovalException`, `LedgerException` or `StockException`; the user sees the message.
- Inject dependencies through the constructor; no `app()` lookups. `env()` only in `config/`.
- PHPStan has no baseline and ESLint allows no warnings: fix, do not suppress.

## Tests

Every fix comes with a test that fails without it. `EveryPageTest` opens every page with sample data:
a new page is covered once it has a route and a record to show.
