# Natanem Engineering ERP

An enterprise-grade construction and engineering enterprise resource planning (ERP) platform built on **Laravel 12 (PHP 8.2)** and **Inertia.js + React 19**, backed by **PostgreSQL 16**.

---

## 🏗 Architecture & Modules

### 1. Unified Single-Page Application (SPA)
- **Frontend Stack:** React 19, Inertia.js, Tailwind CSS v4, daisyUI (Natanem Executive Theme), Lucide Icons, and ApexCharts.
- **Calendar Support:** Dual Ethiopian & Gregorian calendar subsystem with automated conversion and display toggles.
- **Role-Based Routing:** Automated dashboard dispatching based on verified Spatie roles and permissions.

### 2. Operational Modules
- **Human Resources:** Employee directory, department & position management, attendance tracking (morning/afternoon session credits), leave approvals workflow, and salary analysis.
- **Procurement & Supply Chain:** Purchase Requisitions (PR), Purchase Orders (PO), Goods Receiving Notes (Store Receiving Vouchers), and Vendor management.
- **Inventory & Asset Management:** Categorized stock items, asset classifications, item lending (loans) with atomic database lock reservations, return workflows, and full audit logs.
- **Fleet & Heavy Machinery:** Equipment registration, maintenance work orders, run-time logs, and service status tracking.
- **Finance & Contracts:** Expense vouchers, client interim payment certificates (IPC), subcontractor measurement sheets, and financial dashboard metrics.
- **Site Operations & EDMS:** Daily Project Reports (DPR), Engineering Document Management (blueprints, revisioning, approval states), and Casual Labor muster rolls.
- **Paper Prints & QR Verification:** Dedicated print-styled vouchers, gate passes, and work orders accompanied by cryptographically signed, public QR code verification routes.

---

## 🧱 Tech Stack

| Component | Technology | Description |
|---|---|---|
| **Backend Framework** | Laravel 12.x | PHP 8.2+ with strict typing (`declare(strict_types=1)`) |
| **Frontend Framework** | React 19 & Inertia.js 2.x | Component-driven SPA without API boilerplate |
| **Styling & Theme** | Tailwind CSS v4 + daisyUI | Executive Navy & Construction Amber design system |
| **Database** | PostgreSQL 16 | Relational data persistence with UUIDs & foreign keys |
| **Access Control** | Spatie Laravel Permission 6.x | Role & permission middleware (`Administrator`, `HR`, `Inventory`, `Finance`) |
| **Code Quality** | PHPStan / Larastan (Level 8) | **0 baseline technical debt** across all models, controllers, and requests |
| **Environment** | Laravel Sail (Docker) | Isolated local dev environment (`php82-composer`, `postgres:16-alpine`) |

---

## 🚀 Getting Started

### Prerequisites
- Docker & Docker Compose **or** PHP 8.2+, Composer, Node.js 20+, and PostgreSQL 16.

### Running with Laravel Sail (Recommended)

1. **Clone and enter repository:**
   ```bash
   git clone <repo-url> Construction_ERP
   cd Construction_ERP
   ```

2. **Initialize Environment Configuration:**
   ```bash
   cp .env.example .env
   ```

3. **Start Docker Environment:**
   ```bash
   ./vendor/bin/sail up -d
   ```

4. **Install Dependencies & Run Migrations:**
   ```bash
   ./vendor/bin/sail composer install
   ./vendor/bin/sail artisan key:generate
   ./vendor/bin/sail artisan migrate --seed
   ./vendor/bin/sail npm install
   ./vendor/bin/sail npm run build
   ```

5. **Access Application:**
   Navigate to `http://localhost` in your browser.

---

## 🧪 Quality & Testing

- **Static Analysis (PHPStan Level 8):**
  ```bash
  ./vendor/bin/sail phpstan analyse
  ```
- **Automated Test Suite (PHPUnit):**
  ```bash
  ./vendor/bin/sail artisan test
  ```
- **Code Styling (Laravel Pint):**
  ```bash
  ./vendor/bin/sail pint --test
  ```

---

## 📁 Repository Structure

```
├── app/
│   ├── Http/
│   │   ├── Controllers/     # Admin, Finance, HR, Inventory, Operations, Verification
│   │   ├── Middleware/      # Spatie RoleMiddleware, PreventBackHistory, RedirectIfAuthenticated
│   │   └── Requests/        # FormRequests with strict validation rules and role authorization
│   ├── Mail/                # Notification mailables (6 request & approval classes)
│   ├── Models/              # Eloquent models with typed properties & relationships
│   ├── Notifications/       # System & email notifications
│   └── Services/            # Business domain services (Attendance, Inventory, HR, Assets)
├── database/
│   ├── migrations/          # Complete schema definition
│   └── seeders/             # System settings, roles, demo dataset seeders
├── resources/
│   ├── css/
│   │   └── app.css          # Design system stylesheet (Tailwind v4 + daisyUI)
│   ├── js/
│   │   ├── Components/      # Shared React components (Calendar, Charts, Layouts)
│   │   ├── Layouts/         # AuthenticatedLayout, GuestLayout
│   │   ├── Pages/           # React page components (Admin, Dashboards, HR, Inventory, etc.)
│   │   └── Utils/           # Ethiopian calendar conversions and utilities
│   └── views/
│       ├── app.blade.php    # Single Inertia HTML entry point
│       ├── emails/          # Transactional email blade templates
│       ├── prints/          # Dedicated paper print templates
│       └── verification/    # Public QR verification view templates
└── routes/
    ├── web.php              # Root web routes & print/document endpoints
    ├── admin.php            # Administrator & system configuration routes
    ├── hr.php               # Human resource management routes
    ├── inventory.php        # Procurement & inventory management routes
    ├── finance.php          # Accounting & project financial routes
    └── api.php              # Sanctum API token routes
```
