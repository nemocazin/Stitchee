import { locales, setLocale, type Locale } from '$lib/generated/paraglide/runtime';

/**
 * Checks if a given value is a valid locale of the app.
 * @param value The value to check.
 * @returns True if the value is a valid locale, false otherwise.
 */
const isLocale = (value: string | undefined): value is Locale =>
    typeof value === 'string' && (locales as readonly string[]).includes(value);

/**
 * Switches the locale of the app and updates the URL accordingly.
 * @param locale The new locale to switch to.
 */
export async function switchLocale(locale: Locale): Promise<void> {
    await setLocale(locale, { reload: false });

    const url = new URL(window.location.href);
    const pathSegments = url.pathname.split('/').filter(Boolean);
    const pathLocale = pathSegments[0];

    if (pathSegments.length > 0 && isLocale(pathLocale)) {
        pathSegments[0] = locale;
        url.pathname = `/${pathSegments.join('/')}`;
    } else {
        url.pathname = `/${locale}`;
    }

    window.location.assign(url.toString());
}
