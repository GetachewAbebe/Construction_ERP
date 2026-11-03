import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import {
    getCalendarPreference,
    setCalendarPreference,
} from '@/Utils/ethiopianCalendar';

/**
 * Universal 2-Option Calendar Switcher (Gregorian or Ethiopian only).
 * Automatically updates every page across the entire application.
 */
export default function CalendarToggle({ className = '' }) {
    const [preference, setPreference] = useState(getCalendarPreference());

    useEffect(() => {
        const handlePrefChange = (e) => {
            setPreference(e.detail === 'ec' ? 'ec' : 'gc');
        };
        window.addEventListener('calendar-preference-changed', handlePrefChange);
        return () => {
            window.removeEventListener('calendar-preference-changed', handlePrefChange);
        };
    }, []);

    return (
        <div
            className={`inline-flex items-center p-0.5 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-xs ${className}`}
            role="group"
            aria-label="Calendar system toggle"
        >
            {/* 1. Gregorian Calendar Option */}
            <button
                type="button"
                onClick={() => setCalendarPreference('gc')}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                    preference === 'gc'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
                title="Switch to Gregorian Calendar"
            >
                <CalendarIcon className="w-3 h-3 shrink-0" />
                <span className="hidden lg:inline">Gregorian</span>
                <span className="lg:hidden">GC</span>
            </button>

            {/* 2. Ethiopian Calendar Option */}
            <button
                type="button"
                onClick={() => setCalendarPreference('ec')}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                    preference === 'ec'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
                title="Switch to Ethiopian Calendar (ዓ.ም)"
            >
                <span className="hidden lg:inline">Ethiopian (ዓ.ም)</span>
                <span className="lg:hidden">EC</span>
            </button>
        </div>
    );
}
