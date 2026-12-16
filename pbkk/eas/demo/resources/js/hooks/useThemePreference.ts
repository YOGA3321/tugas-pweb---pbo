import { useCallback, useEffect, useState } from 'react';
import { applyThemeAttributes } from '@/Components/AppLayout';
import type { AccentName, ThemeMode } from '@/types';

const STORAGE_KEY = 'pk_theme';

/**
 * Mengelola state tema terang/gelap dan aksen warna dari localStorage secara konsisten.
 */
export function useThemePreference() {
    const [themeMode, setThemeMode] = useState<ThemeMode>('light');
    const [accent, setAccent] = useState<AccentName>('blue');

    useEffect(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                const mode: ThemeMode = parsed.mode === 'dark' ? 'dark' : 'light';
                const acc: AccentName = parsed.accent || 'blue';
                setThemeMode(mode);
                setAccent(acc);
                applyThemeAttributes(mode, acc);
                return;
            } catch {
                // Abaikan JSON corrupt agar fallback default berjalan mulus
            }
        }
        applyThemeAttributes('light', 'blue');
    }, []);

    const toggleTheme = useCallback(() => {
        setThemeMode((prev) => {
            const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: next, accent, locale: 'id' }));
            applyThemeAttributes(next, accent);
            return next;
        });
    }, [accent]);

    return { themeMode, accent, toggleTheme };
}
