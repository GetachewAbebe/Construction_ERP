# Natanem Engineering ERP

Construction and engineering ERP for Natanem Engineering: projects, procurement, inventory, fleet,
site labour, HR and payroll, built on a double-entry general ledger that every module posts to.

**Stack:** Laravel 12 (PHP 8.2+) · Inertia.js + React 19 · Tailwind CSS v4 + daisyUI · PostgreSQL 16 ·
Spatie Laravel Permission. Amounts are in ETB; the Ethiopian calendar is supported in the UI.

---

## Contents

- [Modules](#modules)
- [How the books work](#how-the-books-work)
- [Controls](#controls)
- [Local development](#local-development)
- [Configuration](#configuration)
- [Console commands](#console-commands)
- [Deployment](#deployment)
- [Go-live checklist](#go-live-checklist)
- [Repository layout](#repository-layout)
- [Known limitations](#known-limitations)

---

## Modules

| Area | What it does | Where |
|---|---|---|
| **General ledger** | Chart of accounts, immutable journal (corrections by reversal), monthly fiscal periods with close/reopen, trial balance, profit & loss, balance sheet, manual journals | Finance → General Ledger |
| **Projects & cost control** | Contract value, cost codes (budget lines), budget baseline lock, change orders, budget vs committed vs actual vs forecast per cost code | Projects → *project* → Cost Control |
| **Client billing** | Interim payment certificates (IPC) with retention, advance recovery and VAT; certification; client receipts | Finance → Projects & Billing |
| **Receivables** | Aging of certified amounts, retention held by clients, advance received / recovered, retention release | Finance → Receivables |
| **Procurement** | Requisitions → purchase orders (approval above a threshold) → goods receipts | Inventory |
| **Payables** | Supplier invoices with three-way match (PO / receipt / invoice), approval, payments, credit notes, vendor aging | Finance → Payables |
| **Inventory** | Warehouses and site stores, moving-average cost, per-item reorder levels, store issues to projects, returns from site, transfers, stock adjustments, valuation reconciled to the ledger | Inventory |
| **Subcontractors** | Measurement certificates (submit → approve), payments with withholding, retention release | Projects & Billing → Subcontractors |
| **Expenses** | Expense vouchers, approval with limits, payment | Finance → Expenses |
| **Fleet** | Equipment register, maintenance work orders that consume stock parts | Inventory → Fleet |
| **Fixed assets** | Asset register, capitalise from purchase / opening balance / inventory, monthly straight-line depreciation, disposal | Finance → Fixed Assets |
| **Site labour** | Casual workers, daily muster rolls, wage payouts | Payroll & Labor |
| **HR & payroll** | Employees, attendance, leave; monthly payroll with PAYE, pension 7 % / 11 %, payslips, approval and payment | HR → Payroll |
| **Taxes** | Balances owed for VAT (net of input VAT), withholding tax, PAYE and pension; remittance recording | Finance → Taxes |
| **Documents** | Engineering document register, daily progress reports, printable vouchers with QR verification | Operations |

---

## How the books work

Every business event posts one balanced journal entry, in the same database transaction as the
document change. If the posting is refused (closed period, unbalanced lines), the action is rolled
back and the user sees the reason.

- `app/Services/Ledger/Ledger.php` is the only writer of journal entries. It checks balance, account
  status and the fiscal period, and guarantees one entry per document and event.
- `app/Services/Ledger/Postings/` (one class per business area) translates each document into journal lines. Each method
  documents its debits and credits.
- `config/ledger.php` maps posting roles (e.g. `accounts_payable`) to account codes. To redirect
  postings, change the code there rather than in PHP.
- Journal lines carry `project_id` and `project_cost_code_id`, so project reports are read straight
  from the ledger.
- `app/Services/InventoryService.php` is the only writer of stock. It keeps the moving-average cost
  and writes a valued stock movement for every change.
- Dashboards read money balances and results from the ledger (`LedgerReports`), never by summing
  documents, so they agree with the trial balance. Commitments (open POs, uncertified subcontract
  balances, approved unpaid wages) come from `App\Services\Projects\Commitments`, shared by project
  cost control and the finance dashboard's work-in-progress schedule.
- Document numbers (PO-2026-0001, GRN-…, SINV-…) come from `App\Services\DocumentNumbers`, which
  increments a per-series counter atomically, so concurrent users never collide.

Main postings:

| Event | Debit | Credit |
|---|---|---|
| Goods received against a PO | Inventory, or Materials cost (non-stock) | Goods received not invoiced |
| Supplier invoice approved | GRNI, VAT input, price variance | Accounts payable, withholding tax |
| Store issue to a project | Materials cost (project, cost code) | Inventory |
| Expense voucher approved / paid | Expense account by category / Accrued expenses | Accrued expenses / Cash or bank |
| Client IPC certified | Receivable, retention receivable, advance recovered | Contract revenue, VAT output |
| Subcontractor certificate approved | Subcontract cost | Subcontractor payable, retention payable |
| Payroll approved | Salaries, employer pension | PAYE, pension, deductions, salaries payable |
| Depreciation | Depreciation (by project) | Accumulated depreciation |

---

## Controls

| Control | Default | Where to change |
|---|---|---|
| Nobody approves their own request (expenses, requisitions, POs, loans, leave, certificates, invoices, change orders, payroll) | On, including administrators | `APPROVALS_SEGREGATION_OF_DUTIES` |
| Financial Manager approval limit for expenses and supplier invoices (above → Administrator) | 500,000 ETB | `APPROVALS_EXPENSE_LIMIT_FINANCE` |
| Muster roll approval limit for Finance and HR (above → Administrator) | 500,000 ETB | `APPROVALS_MUSTER_ROLL_LIMIT` |
| Work order completion limit for Inventory (above → Administrator) | 500,000 ETB | `APPROVALS_WORK_ORDER_LIMIT` |
| Work orders above this are completed by someone other than who opened them | 50,000 ETB | `APPROVALS_WORK_ORDER_INDEPENDENT_ABOVE` |
| Purchase orders needing approval before goods can be received | ≥ 500,000 ETB incl. VAT | `APPROVALS_PO_THRESHOLD` |
| Supplier invoice price tolerance vs PO | 2 % | `PAYABLES_PRICE_TOLERANCE_PERCENT` |
| Receiving more than ordered on a PO line | 5 % | `PAYABLES_OVER_RECEIPT_TOLERANCE_PERCENT` |
| Withholding tax on supplies / services | 2 % from 10,000 / 3,000 ETB | `PAYABLES_WITHHOLDING_*` |
| Payroll approvers | Administrator only | `config/payroll.php` |
| Budget changes after the baseline is locked | Only through approved change orders | — |
| Posting into a closed fiscal period | Refused | Finance → General Ledger → Fiscal Periods |

**Roles and access.** There are four roles, defined in `App\Enums\UserRole`: `Administrator`,
`FinancialManager`, `InventoryManager`, `HumanResourceManager`. Spatie roles are the single source of
truth; `users.role` is only a display copy. Every route group declares the roles it allows
(`->middleware('role:Administrator,FinancialManager')`). Each role's area (admin / finance / inventory /
hr) comes from `UserRole::area()`, and the frontend reads it through the `useRole()` hook. Never
match on role-name text.

---

## Local development

Requirements: PHP 8.2+, Composer, Node.js 20+, PostgreSQL 16 (or Docker via Laravel Sail).

```bash
cp .env.example .env                 # set DB_* for your PostgreSQL
composer install
php artisan key:generate
php artisan migrate --seed           # seeds roles, an admin user and demo data
npm install
npm run dev                          # or: npm run build
php artisan serve                    # http://127.0.0.1:8000
```

With Sail: `./vendor/bin/sail up -d`, then prefix the commands above with `./vendor/bin/sail`.

### Quality checks

```bash
php artisan test --env=testing       # PHPUnit feature tests (PostgreSQL database "natanem_test")
vendor/bin/phpstan analyse           # Larastan level 8, no baseline
vendor/bin/pint --test               # code style
npm run build                        # frontend compiles
```

The test suite uses PostgreSQL (see `phpunit.xml` / `.env.testing`); create the `natanem_test`
database first. CI (`.github/workflows/ci.yml`) runs the same checks on every push.

CI checks formatting on the whole tree (`pint --test app config database resources routes tests public`),
so keep the tree Pint-clean: run `vendor/bin/pint` on what you change before pushing.

---

## Configuration

| File | Purpose |
|---|---|
| `config/ledger.php` | Posting roles → account codes; expense category → account mapping; cash payment methods; fiscal year start (default 8 July = 1 Hamle) |
| `config/approvals.php` | Segregation of duties, approval limits, PO threshold, approver roles |
| `config/payables.php` | Three-way-match price tolerance, withholding rates and thresholds, default payment days |
| `config/payroll.php` | Income tax brackets, pension rates, days per month, preparer / approver roles |
| `config/inertia.php` | Inertia page path (`resources/js/Pages`) |

**Tax brackets in `config/payroll.php` must be confirmed by your accountant before the first live
payroll.** The file holds the 2025 schedule (0 % up to 2,000 ETB … 35 % above 14,000 ETB) and, in a
comment, the 2016 schedule.

---

## Console commands

| Command | Use |
|---|---|
| `php artisan ledger:backfill [--dry-run]` | Post documents that existed before the ledger (approved expenses, goods receipts, certified IPCs, client receipts, subcontractor certificates) and settle subcontractor certificates already marked paid. Safe to re-run. |
| `php artisan expenses:settle-historical --before=YYYY-MM-DD --method=Cash [--dry-run]` | Mark approved, unpaid expense vouchers dated before the cut-off as paid on their voucher date. One-off at go-live. |

---

## Deployment

Pushing to `main` deploys to production automatically:

1. GitHub Actions **CI** runs Pint over the whole tree, PHPStan and the tests, and builds the
   frontend (the build is **not** shipped). Any failure stops the release.
2. Only if CI passes, **CD** builds the Vite frontend bundle (`npm ci && npm run build`), publishes
   `frontend-build.tar.gz` (plus `.sha256`) to the `frontend-build` GitHub Release, and calls the
   deployment webhook (`public/deploy-webhook.php`) on the server.
3. The server runs `deploy.sh`: download & SHA-256 verify `frontend-build.tar.gz` → maintenance
   mode → `git reset --hard origin/main` → `composer install --no-dev` →
   **`php artisan migrate --force`** → config/route/view cache → extract `public/build` & copy
   `public/` to the web root → back online.

Consequence:

- **Migrations run in production as soon as a change reaches `main`.** Back up the production
  database before merging migration changes.

---

## Go-live checklist

- [ ] Change the passwords of every seeded account: the defaults in `config/seeder.php` are public in this repository. Never run `--seed` in production without setting them in the environment.
- [ ] Run `php artisan files:make-private` once.
- [ ] Keep `APP_KEY` safe and unchanged: printed QR codes are signed with it.
- [ ] Check the shift times under Attendance Settings; lateness is judged by them.

For the release that introduces the ledger and the modules above. Do the technical steps first,
then the finance steps, each in order.

### Technical

1. Back up the production database.
2. Deploy (merge to `main`); confirm migrations and frontend asset sync ran.
3. Run `php artisan ledger:backfill --dry-run`, review, then `php artisan ledger:backfill`.

### Finance and operations

1. **Settle old expense vouchers:** decide the cut-off (the day payment recording starts) and
   method, then run `expenses:settle-historical` (dry run first).
2. **Opening balances:** post one manual journal for cash on hand and each bank balance against
   Opening Balance Equity (3200), as of the go-live date.
3. **Client advances:** record advances already received (Finance → Receivables). The page flags
   projects where certificates recovered an advance that was never recorded.
4. **Stock values:** set an opening unit cost on every stocked item (Inventory → Valuation lists
   uncosted items). Move machinery held as stock into Fixed Assets instead.
5. **Fixed assets:** register existing plant, vehicles and buildings as opening balances, with
   depreciation to date.
6. **Employees:** enter salary, TIN, pension number and bank details for everyone on payroll.
7. **Projects:** enter each project's contract value, add cost codes and budgets, then lock the
   baseline.
8. **Controls:** confirm the approval limits, PO threshold, withholding settings and payroll tax
   brackets; make sure at least two people can approve in each area (self-approval is blocked).
9. **Check:** Finance → General Ledger → Trial Balance shows *Balanced*, and Inventory → Valuation
   shows *Reconciled*. Close the months that are final (Fiscal Periods).

---

## Repository layout

```
app/
├── Console/Commands/        ledger:backfill, expenses:settle-historical, …
├── Http/Controllers/        Admin, Contracts, Finance (incl. Ledger), HR, Inventory, Labor,
│                            Operations, Payroll
├── Models/                  Eloquent models (documents, ledger, stock, payroll, assets)
└── Services/
    ├── Ledger/              Ledger (writer), Postings/ (document → entry), LedgerReports
    ├── Approvals/           ApprovalRules (segregation of duties, limits; used by app/Policies)
    ├── Payables/            Supplier invoices, payments, credit notes, aging
    ├── Projects/            Cost control, contract settlement (subcontractors, advances, retention)
    ├── Payroll/             Calculator and payroll runs
    ├── Assets/              Fixed assets and depreciation
    ├── Tax/                 Statutory remittances
    ├── InventoryService.php Stock movements and costing
    └── DocumentNumbers.php  Race-free document numbering
config/                      ledger, approvals, payables, payroll, …
database/migrations/         Schema; ledger accounts are seeded by migrations
resources/js/
├── Components/              Shared UI (Ledger shell, Payables shell, cost code picker, …)
├── Layouts/                 AuthenticatedLayout (navigation per role)
└── Pages/                   Inertia pages per area
routes/                      web, admin, hr, inventory, finance, labor, payroll, api
tests/Feature/               End-to-end feature tests per module
```

---

## Known limitations

- Single currency (ETB); no foreign-currency purchases or exchange differences.
- One bank account in the ledger (1020) and no bank reconciliation.
- Supplier credit notes apply only while an invoice still has a balance due.
- Depreciation is straight-line only and runs one month at a time.
- PO approval threshold applies to the PO total; requisitions have no amount limit.
- `.env.testing` is committed; it must only ever contain throwaway test credentials.
- The frontend build tooling (Vite 5 / esbuild) has one moderate advisory affecting only the local
  dev server; fixing it needs a Vite major upgrade.
