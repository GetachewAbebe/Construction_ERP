import { useEffect, useState } from 'react';
import { getCalendarPreference, setCalendarPreference } from '@/Utils/ethiopianCalendar';

const OPTIONS = [
    { value: 'gc', label: 'Gregorian' },
    { value: 'ec', label: 'Ethiopian' },
];

/** Which calendar dates are shown in, everywhere in the application. */
export default function CalendarToggle({ className = '' }) {
    const [preference, setPreference] = useState(getCalendarPreference());

    useEffect(() => {
        const onChange = (event) => setPreference(event.detail === 'ec' ? 'ec' : 'gc');
        window.addEventListener('calendar-preference-changed', onChange);
        return () => window.removeEventListener('calendar-preference-changed', onChange);
    }, []);

    return (
        <div role="group" aria-label="Calendar" className={`inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 ${className}`}>
            {OPTIONS.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={preference === option.value}
                    onClick={() => setCalendarPreference(option.value)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${preference === option.value
                        ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}
