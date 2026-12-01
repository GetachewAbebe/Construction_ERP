import { useEffect, useState } from 'react';

const KEY = 'erp-theme';

/** Light or dark, remembered in this browser; follows the system until the user chooses. */
export default function useTheme() {
    const [dark, setDark] = useState(() => {
        if (typeof window === 'undefined') return false;
        const saved = localStorage.getItem(KEY);
        return saved === 'natanem-dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    });

    useEffect(() => {
        const theme = dark ? 'natanem-dark' : 'natanem';
        document.getElementById('html-root')?.setAttribute('data-theme', theme);
        document.documentElement.classList.toggle('dark', dark);
        localStorage.setItem(KEY, theme);
    }, [dark]);

    return { dark, toggle: () => setDark((value) => !value) };
}
