import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { baseLocale, getLocale, isLocale, overwriteGetLocale, type Locale } from '$lib/generated/paraglide/runtime';

/** Where the language chosen by the user is saved. */
const STORAGE_KEY = 'stitchee-locale';

// The messages read the language from this state, so the texts are updated without reloading the app.
let currentLocale = $state<Locale>(baseLocale);
overwriteGetLocale(() => currentLocale);

/**
 * Uses a language for all the texts.
 * @param locale The language to use.
 */
export function applyLocale(locale: Locale): void {
    currentLocale = locale;

    // There is no document while the pages are generated.
    if (typeof document !== 'undefined') {
        document.documentElement.lang = locale;
    }
}

/**
 * Finds the language to use when the app starts.
 * @returns The last language chosen by the user, or the default one.
 */
export function getSavedLocale(): Locale {
    const savedLocale = localStorage.getItem(STORAGE_KEY);
    if (isLocale(savedLocale)) {
        return savedLocale;
    }
    return baseLocale;
}

/**
 * Changes the language of the app, and saves it for the next start.
 * @details The page stays the same one, so the pattern is not lost.
 * @param locale The new language.
 */
export async function switchLocale(locale: Locale): Promise<void> {
    localStorage.setItem(STORAGE_KEY, locale);
    await goto(resolve('/[locale]', { locale }), { keepFocus: true, noScroll: true, replaceState: true });
}

/**
 * Writes a number as in the language of the app.
 * @param value The number.
 * @returns The number with its separators.
 */
export function formatNumber(value: number): string {
    return value.toLocaleString(getLocale());
}
