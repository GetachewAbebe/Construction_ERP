<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PayrollRunStatus;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $run_no
 * @property int $period_year
 * @property int $period_month
 * @property Carbon $period_start
 * @property Carbon $period_end
 * @property PayrollRunStatus $status
 * @property string $total_gross
 * @property string $total_income_tax
 * @property string $total_employee_pension
 * @property string $total_employer_pension
 * @property string $total_other_deductions
 * @property string $total_net_pay
 * @property int|null $prepared_by
 * @property int|null $approved_by
 * @property Carbon|null $approved_at
 * @property Carbon|null $paid_at
 * @property int|null $paid_by
 * @property string|null $payment_method
 * @property string|null $payment_reference
 * @property-read Collection<int, PayrollLine> $lines
 */
class PayrollRun extends Model
{
    protected $fillable = [
        'run_no', 'period_year', 'period_month', 'period_start', 'period_end', 'status',
        'total_gross', 'total_income_tax', 'total_employee_pension', 'total_employer_pension',
        'total_other_deductions', 'total_net_pay', 'prepared_by', 'approved_by', 'approved_at',
        'paid_at', 'paid_by', 'payment_method', 'payment_reference',
    ];

    protected $casts = [
        'status' => PayrollRunStatus::class,
        'period_start' => 'date',
        'period_end' => 'date',
        'approved_at' => 'datetime',
        'paid_at' => 'date',
        'total_gross' => 'decimal:2',
        'total_income_tax' => 'decimal:2',
        'total_employee_pension' => 'decimal:2',
        'total_employer_pension' => 'decimal:2',
        'total_other_deductions' => 'decimal:2',
        'total_net_pay' => 'decimal:2',
    ];

    /**
     * @return HasMany<PayrollLine, $this>
     */
    public function lines(): HasMany
    {
        return $this->hasMany(PayrollLine::class)->orderBy('employee_name');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function preparer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'prepared_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
