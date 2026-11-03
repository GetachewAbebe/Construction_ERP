<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Vendor extends Model
{
    /** @use HasFactory<\Database\Factories\VendorFactory> */
    use HasFactory; // SoftDeletes;

    protected $fillable = [
        'name',
        'code',
        'slug',
        'contact_person',
        'email',
        'phone',
        'alternate_phone',
        'address',
        'city',
        'country',
        'tax_id',
        'vat_registration_no',
        'payment_terms',
        'bank_details',
        'category',
        'rating',
        'is_active',
        'internal_notes',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'rating' => 'decimal:2',
    ];

    /**
     * Boot: Auto-generate code and slug if not provided.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->name);
            }
            if (empty($model->code)) {
                $model->code = $model->generateUniqueCode($model->name);
            }
        });
    }

    /**
     * Generate a professional unique code (e.g., VEN-NAME-001)
     */
    public function generateUniqueCode(string $name): string
    {
        $cleaned = (string) preg_replace('/[^A-Z]/', '', strtoupper($name));
        $prefix = strtoupper(substr($cleaned, 0, 3));
        if (strlen($prefix) < 3) {
            $prefix = 'VEN';
        }

        $count = static::where('code', 'LIKE', $prefix.'-%')->count() + 1;
        $code = $prefix.'-'.str_pad((string) $count, 3, '0', STR_PAD_LEFT);

        // Ensure real uniqueness
        while (static::where('code', $code)->exists()) {
            $count++;
            $code = $prefix.'-'.str_pad((string) $count, 3, '0', STR_PAD_LEFT);
        }

        return $code;
    }

    /**
     * Scope: Active vendors only.
     *
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeActive(Builder $query): Builder
    {
        if (\Illuminate\Support\Facades\Schema::hasColumn('vendors', 'is_active')) {
            return $query->where('is_active', true);
        }

        return $query;
    }

    /**
     * @return HasMany<PurchaseOrder, $this>
     */
    public function purchaseOrders(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class);
    }

    /**
     * @return HasMany<GoodsReceivingNote, $this>
     */
    public function goodsReceivingNotes(): HasMany
    {
        return $this->hasMany(GoodsReceivingNote::class);
    }
}
