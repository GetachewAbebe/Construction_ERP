import { useState, useEffect } from 'react';
import { Building2, Moon, Sun } from 'lucide-react';
import CalendarToggle from '@/Components/CalendarToggle';

export default function GuestLayout({ children }) {
    const [darkMode, setDarkMode] = useState(() => {
        if (typeof window === 'undefined') return false;
        const saved = localStorage.getItem('erp-theme');
        return saved === 'natanem-dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    });

    useEffect(() => {
        const theme = darkMode ? 'natanem-dark' : 'natanem';
        const htmlRoot = document.getElementById('html-root');
        if (htmlRoot) {
            htmlRoot.setAttribute('data-theme', theme);
        }
        localStorage.setItem('erp-theme', theme);
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [darkMode]);

    const toggleTheme = () => {
        setDarkMode((prev) => !prev);
    };

    return (
        <div className="relative min-h-screen flex flex-col justify-between bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 selection:bg-blue-900 selection:text-white transition-colors duration-300 overflow-hidden">
            {/* Clean Enterprise Guest Header */}
            <header className="relative z-20 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md">
                <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <span className="flex w-8 h-8 items-center justify-center rounded-lg bg-blue-700 text-white">
                            <Building2 className="w-4.5 h-4.5" aria-hidden />
                        </span>
                        <div className="leading-tight">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                Natanem ERP
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                                Engineering &amp; Construction PLC
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <CalendarToggle />
                        <button
                            onClick={toggleTheme}
                            type="button"
                            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                            className="flex w-9 h-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            {darkMode ? (
                                <Sun className="w-4 h-4 text-amber-400" />
                            ) : (
                                <Moon className="w-4 h-4 text-slate-700" />
                            )}
                        </button>
                    </div>
                </div>
            </header>

            {/* Centered Auth Card Area */}
            <main className="relative z-10 w-full max-w-md mx-auto my-auto px-4 py-10">
                {children}
            </main>

            {/* Enterprise Footer */}
            <footer className="relative z-10 w-full border-t border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80">
                <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                        &copy; {new Date().getFullYear()} Natanem Engineering &amp; Construction PLC
                    </span>
                    <span className="text-slate-400 dark:text-slate-500">
                        Construction Enterprise Resource Planning
                    </span>
                </div>
            </footer>
        </div>
    );
}
