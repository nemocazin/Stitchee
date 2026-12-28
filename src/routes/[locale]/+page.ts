import { locales, setLocale, type Locale } from '$lib/generated/paraglide/runtime.js';

export const prerender = true;

// Set the locale of the app based on the URL parameter.
export const load = ({ params }: { params: { locale: Locale } }): void => {
    setLocale(params.locale, { reload: false });
};

// This function is used by SvelteKit to determine which pages to prerender.
// In this case, we want to prerender a page for each locale of the app.
export function entries(): { locale: Locale }[] {
    return locales.map(locale => ({ locale }));
}
