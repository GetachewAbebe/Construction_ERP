<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\EthiopianCalendarService;
use App\Services\Ledger\Ledger;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class LedgerAndCalendarTest extends TestCase
{
    public function test_ledger_to_cents_handles_scalars_strings_and_rounding(): void
    {
        $this->assertSame(0, Ledger::toCents(null));
        $this->assertSame(0, Ledger::toCents(0));
        $this->assertSame(10050, Ledger::toCents(100.5));
        $this->assertSame(10055, Ledger::toCents('100.55'));
        $this->assertSame(1235, Ledger::toCents(12.345));
        $this->assertSame(-5025, Ledger::toCents('-50.25'));
    }

    public function test_ethiopian_calendar_round_trips_dates_and_leap_years(): void
    {
        // Meskerem 1, 2019 EC = September 11, 2026 GC (2019 is an Ethiopian leap year: 2019 % 4 === 3)
        $ec = EthiopianCalendarService::toEthiopian('2026-09-11');

        $this->assertSame(2019, $ec['year']);
        $this->assertSame(1, $ec['month']);
        $this->assertSame(1, $ec['day']);
        $this->assertTrue($ec['is_leap_year']);
        $this->assertSame('2019-01-01', $ec['iso']);

        $gc = EthiopianCalendarService::toGregorian(2019, 1, 1);
        $this->assertSame('2026-09-11', $gc->toDateString());
        $this->assertSame(6, EthiopianCalendarService::daysInMonth(2019, 13));
        $this->assertSame(5, EthiopianCalendarService::daysInMonth(2018, 13));
    }

    public function test_ethiopian_calendar_rejects_invalid_month(): void
    {
        $this->expectException(InvalidArgumentException::class);

        EthiopianCalendarService::daysInMonth(2018, 14);
    }
}

