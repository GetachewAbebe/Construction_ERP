<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\CasualLaborer;
use App\Models\ClientPaymentCertificate;
use App\Models\ClientPaymentReceipt;
use App\Models\MusterRoll;
use App\Models\MusterRollItem;
use App\Models\Project;
use App\Models\Subcontractor;
use App\Models\SubcontractorCertificate;
use App\Models\User;
use Illuminate\Database\Seeder;

class FinanceAndLaborSeeder extends Seeder
{
    public function run(): void
    {
        $projects = Project::all();
        if ($projects->isEmpty()) {
            return;
        }

        $boleRoad = $projects->firstWhere('name', 'Bole Road Rejuvenation') ?? $projects[0];
        $derbaSite = $projects->firstWhere('name', 'Derba Site Expansion') ?? ($projects[1] ?? $projects[0]);
        $waserbiSite = $projects->firstWhere('name', 'Waserbi Warehouse') ?? ($projects[2] ?? $projects[0]);

        $adminUser = User::role('Administrator')->first() ?? User::first();
        $financeUser = User::where('role', 'FinancialManager')->first() ?? $adminUser;

        // 1. Seed Casual Laborers
        $laborersData = [
            ['first_name' => 'Abebe', 'last_name' => 'Kebede', 'trade' => 'Mason', 'skill_level' => 'Skilled', 'daily_wage_rate' => 850.00, 'overtime_hourly_rate' => 160.00, 'project_id' => $boleRoad->id],
            ['first_name' => 'Dawit', 'last_name' => 'Hailu', 'trade' => 'Bar Bender / Steel Fixer', 'skill_level' => 'Skilled', 'daily_wage_rate' => 900.00, 'overtime_hourly_rate' => 170.00, 'project_id' => $boleRoad->id],
            ['first_name' => 'Tolosa', 'last_name' => 'Gudina', 'trade' => 'Carpenter / Formwork', 'skill_level' => 'Skilled', 'daily_wage_rate' => 850.00, 'overtime_hourly_rate' => 160.00, 'project_id' => $boleRoad->id],
            ['first_name' => 'Yared', 'last_name' => 'Tesfaye', 'trade' => 'Daily Laborer (Unskilled)', 'skill_level' => 'Unskilled', 'daily_wage_rate' => 450.00, 'overtime_hourly_rate' => 85.00, 'project_id' => $boleRoad->id],
            ['first_name' => 'Mulugeta', 'last_name' => 'Berhanu', 'trade' => 'Daily Laborer (Unskilled)', 'skill_level' => 'Unskilled', 'daily_wage_rate' => 450.00, 'overtime_hourly_rate' => 85.00, 'project_id' => $boleRoad->id],
            ['first_name' => 'Kassahun', 'last_name' => 'Worku', 'trade' => 'Plasterer', 'skill_level' => 'Semi-Skilled', 'daily_wage_rate' => 650.00, 'overtime_hourly_rate' => 120.00, 'project_id' => $derbaSite->id],
            ['first_name' => 'Birhanu', 'last_name' => 'Mamo', 'trade' => 'Daily Laborer (Unskilled)', 'skill_level' => 'Unskilled', 'daily_wage_rate' => 450.00, 'overtime_hourly_rate' => 85.00, 'project_id' => $derbaSite->id],
            ['first_name' => 'Getnet', 'last_name' => 'Assefa', 'trade' => 'Daily Laborer (Unskilled)', 'skill_level' => 'Unskilled', 'daily_wage_rate' => 450.00, 'overtime_hourly_rate' => 85.00, 'project_id' => $waserbiSite->id],
        ];

        $laborers = [];
        foreach ($laborersData as $idx => $ld) {
            $code = 'CL-' . str_pad((string) ($idx + 1), 4, '0', STR_PAD_LEFT);
            $laborers[] = CasualLaborer::updateOrCreate(
                ['worker_code' => $code],
                array_merge($ld, [
                    'phone' => '+251911' . rand(100000, 999999),
                    'id_card_number' => 'ID-' . rand(10000, 99999),
                    'is_active' => true,
                    'created_by' => $adminUser?->id,
                ])
            );
        }

            // Clean up any failed attempt
            MusterRollItem::truncate();
            MusterRoll::truncate();

            // Muster Roll 1 for Bole Road
            $mr1 = MusterRoll::create([
                'muster_roll_no' => 'MR-2026-0001',
                'project_id' => $boleRoad->id,
                'date' => now()->subDays(3)->toDateString(),
                'title' => 'Structural Slab Concreting & Steel Binding Crew',
                'supervisor_id' => $adminUser?->id,
                'approved_by' => $adminUser?->id,
                'approved_at' => now()->subDays(2),
                'status' => MusterRoll::STATUS_APPROVED,
                'total_workers' => 5,
                'total_regular_amount' => 3500.00,
                'total_overtime_amount' => 1320.00,
                'total_deductions' => 0.00,
                'total_net_amount' => 4820.00,
                'payment_method' => 'Cash',
                'created_by' => $adminUser?->id,
            ]);

            foreach (array_slice($laborers, 0, 5) as $lab) {
                MusterRollItem::create([
                    'muster_roll_id' => $mr1->id,
                    'casual_laborer_id' => $lab->id,
                    'trade' => $lab->trade,
                    'attendance_status' => 'present',
                    'days_worked' => 1.0,
                    'daily_rate' => (float) $lab->daily_wage_rate,
                    'regular_amount' => (float) $lab->daily_wage_rate,
                    'overtime_hours' => 2.0,
                    'overtime_rate' => (float) $lab->overtime_hourly_rate,
                    'overtime_amount' => (float) $lab->overtime_hourly_rate * 2.0,
                    'deduction_amount' => 0.00,
                    'net_amount' => (float) $lab->daily_wage_rate + ((float) $lab->overtime_hourly_rate * 2.0),
                    'task_assigned' => 'Rebar tying & formwork bracing',
                    'signed' => true,
                ]);
            }

            // Muster Roll 2 for Derba Site (Paid)
            $mr2 = MusterRoll::create([
                'muster_roll_no' => 'MR-2026-0002',
                'project_id' => $derbaSite->id,
                'date' => now()->subDays(6)->toDateString(),
                'title' => 'Warehouse Masonry Wall & Aggregate Unloading',
                'supervisor_id' => $adminUser?->id,
                'approved_by' => $adminUser?->id,
                'approved_at' => now()->subDays(5),
                'status' => MusterRoll::STATUS_PAID,
                'total_workers' => 2,
                'total_regular_amount' => 1100.00,
                'total_overtime_amount' => 350.00,
                'total_deductions' => 0.00,
                'total_net_amount' => 1450.00,
                'payment_method' => 'Telebirr',
                'paid_by' => $financeUser?->id,
                'paid_at' => now()->subDays(4),
                'payout_reference' => 'TB-PAY-98231',
                'created_by' => $adminUser?->id,
            ]);

            foreach (array_slice($laborers, 5, 2) as $lab) {
                MusterRollItem::create([
                    'muster_roll_id' => $mr2->id,
                    'casual_laborer_id' => $lab->id,
                    'trade' => $lab->trade,
                    'attendance_status' => 'present',
                    'days_worked' => 1.0,
                    'daily_rate' => (float) $lab->daily_wage_rate,
                    'regular_amount' => (float) $lab->daily_wage_rate,
                    'overtime_hours' => 1.5,
                    'overtime_rate' => (float) $lab->overtime_hourly_rate,
                    'overtime_amount' => (float) $lab->overtime_hourly_rate * 1.5,
                    'deduction_amount' => 0.00,
                    'net_amount' => (float) $lab->daily_wage_rate + ((float) $lab->overtime_hourly_rate * 1.5),
                    'task_assigned' => 'Block mortar preparation & masonry alignment',
                    'signed' => true,
                ]);
            }

        // 3. Seed FIDIC Client Payment Certificates (IPCs)
        if (ClientPaymentCertificate::count() === 0) {
            // IPC 01 - Bole Road (Partially Paid)
            $ipc1 = ClientPaymentCertificate::create([
                'certificate_no' => 'IPC-BOLE-001',
                'project_id' => $boleRoad->id,
                'ipc_sequence' => 1,
                'period_start' => now()->subMonths(2)->startOfMonth()->toDateString(),
                'period_end' => now()->subMonths(2)->endOfMonth()->toDateString(),
                'submission_date' => now()->subMonths(1)->startOfMonth()->toDateString(),
                'certification_date' => now()->subMonths(1)->addDays(7)->toDateString(),
                'payment_due_date' => now()->subDays(15)->toDateString(),
                'client_name' => 'Addis Ababa City Roads Authority (AACRA)',
                'consultant_name' => 'Core Consulting Engineers PLC',
                'work_description' => 'Earthworks, subgrade grading & curb casting Ch. 0+000 to 1+800',
                'cumulative_gross_amount' => 8500000.00,
                'previous_gross_amount' => 0.00,
                'current_gross_amount' => 8500000.00,
                'materials_on_site' => 1200000.00,
                'retention_rate' => 5.00,
                'retention_deduction' => 425000.00,
                'advance_recoupment_rate' => 10.00,
                'advance_deduction' => 850000.00,
                'other_deductions' => 0.00,
                'subtotal_net_amount' => 8425000.00,
                'tax_rate' => 15.00,
                'tax_amount' => 1263750.00,
                'total_certified_amount' => 9688750.00,
                'amount_paid' => 7500000.00,
                'balance_due' => 2188750.00,
                'status' => 'partially_paid',
                'prepared_by' => $financeUser?->id,
                'approved_by' => $adminUser?->id,
                'notes' => 'First milestone certified by supervising resident engineer.',
            ]);

            ClientPaymentReceipt::create([
                'client_payment_certificate_id' => $ipc1->id,
                'receipt_no' => 'CRCP-2026-0001',
                'payment_date' => now()->subDays(20)->toDateString(),
                'amount' => 7500000.00,
                'payment_method' => 'Bank Transfer',
                'bank_name' => 'Commercial Bank of Ethiopia (CBE)',
                'transaction_reference' => 'FT26090019234',
                'received_by' => $financeUser?->id,
                'notes' => 'Part-payment settlement for IPC #01',
            ]);

            // IPC 02 - Bole Road (Certified, Awaiting Payment)
            ClientPaymentCertificate::create([
                'certificate_no' => 'IPC-BOLE-002',
                'project_id' => $boleRoad->id,
                'ipc_sequence' => 2,
                'period_start' => now()->subMonth()->startOfMonth()->toDateString(),
                'period_end' => now()->subMonth()->endOfMonth()->toDateString(),
                'submission_date' => now()->subDays(10)->toDateString(),
                'certification_date' => now()->subDays(4)->toDateString(),
                'payment_due_date' => now()->addDays(20)->toDateString(),
                'client_name' => 'Addis Ababa City Roads Authority (AACRA)',
                'consultant_name' => 'Core Consulting Engineers PLC',
                'work_description' => 'Crushed stone base course & drainage culverts Ch. 1+800 to 3+200',
                'cumulative_gross_amount' => 14700000.00,
                'previous_gross_amount' => 8500000.00,
                'current_gross_amount' => 6200000.00,
                'materials_on_site' => 800000.00,
                'retention_rate' => 5.00,
                'retention_deduction' => 310000.00,
                'advance_recoupment_rate' => 10.00,
                'advance_deduction' => 620000.00,
                'other_deductions' => 0.00,
                'subtotal_net_amount' => 6070000.00,
                'tax_rate' => 15.00,
                'tax_amount' => 910500.00,
                'total_certified_amount' => 6980500.00,
                'amount_paid' => 0.00,
                'balance_due' => 6980500.00,
                'status' => 'certified',
                'prepared_by' => $financeUser?->id,
                'approved_by' => $adminUser?->id,
                'notes' => 'Certified by Resident Engineer; transmitted to AACRA Finance for check issuance.',
            ]);

            // IPC 01 - Derba Site (Fully Paid)
            $ipcDerba = ClientPaymentCertificate::create([
                'certificate_no' => 'IPC-DERBA-001',
                'project_id' => $derbaSite->id,
                'ipc_sequence' => 1,
                'period_start' => now()->subMonths(3)->startOfMonth()->toDateString(),
                'period_end' => now()->subMonths(3)->endOfMonth()->toDateString(),
                'submission_date' => now()->subMonths(2)->startOfMonth()->toDateString(),
                'certification_date' => now()->subMonths(2)->addDays(10)->toDateString(),
                'payment_due_date' => now()->subMonths(1)->toDateString(),
                'client_name' => 'Derba MIDROC Cement PLC',
                'consultant_name' => 'Bahar Engineering Consultants',
                'work_description' => 'Heavy foundation excavation, retaining wall construction and perimeter fencing',
                'cumulative_gross_amount' => 4500000.00,
                'previous_gross_amount' => 0.00,
                'current_gross_amount' => 4500000.00,
                'materials_on_site' => 500000.00,
                'retention_rate' => 5.00,
                'retention_deduction' => 225000.00,
                'advance_recoupment_rate' => 0.00,
                'advance_deduction' => 0.00,
                'other_deductions' => 0.00,
                'subtotal_net_amount' => 4775000.00,
                'tax_rate' => 15.00,
                'tax_amount' => 716250.00,
                'total_certified_amount' => 5491250.00,
                'amount_paid' => 5491250.00,
                'balance_due' => 0.00,
                'status' => 'paid',
                'prepared_by' => $financeUser?->id,
                'approved_by' => $adminUser?->id,
                'notes' => 'Full payment settled by client finance team.',
            ]);

            ClientPaymentReceipt::create([
                'client_payment_certificate_id' => $ipcDerba->id,
                'receipt_no' => 'CRCP-2026-0002',
                'payment_date' => now()->subMonths(1)->toDateString(),
                'amount' => 5491250.00,
                'payment_method' => 'Direct Wire',
                'bank_name' => 'Awash International Bank',
                'transaction_reference' => 'AW-WIRE-90812',
                'received_by' => $financeUser?->id,
                'notes' => 'Lump-sum clearing for Derba IPC #01',
            ]);
        }

        // 4. Seed Subcontractor & Certificate
        if (Subcontractor::count() === 0) {
            $subcontractor = Subcontractor::create([
                'project_id' => $boleRoad->id,
                'name' => 'Abyssinia Deep Earthworks & Asphalt Subcontracting',
                'trade' => 'Asphalt Paving & Bituminous Surfacing',
                'contract_number' => 'SC-BOLE-04',
                'contract_sum' => 6500000.00,
                'contact_person' => 'Engineer Solomon Zewdu',
                'phone' => '+251911445566',
                'email' => 'contracts@abyssiniaearth.com',
                'status' => 'active',
                'notes' => 'Specialized asphalt paving and road marking trade package.',
            ]);

            SubcontractorCertificate::create([
                'subcontractor_id' => $subcontractor->id,
                'project_id' => $boleRoad->id,
                'approved_by' => $adminUser?->id,
                'certificate_number' => 'IPC-SC-001',
                'period_start' => now()->subMonth()->toDateString(),
                'period_end' => now()->subDays(5)->toDateString(),
                'work_description' => 'Prime coat application and binder course paving 1.2km',
                'gross_amount' => 1250000.00,
                'retention_percent' => 5.00,
                'retention_amount' => 62500.00,
                'net_payable' => 1187500.00,
                'status' => 'approved',
            ]);
        }
    }
}
