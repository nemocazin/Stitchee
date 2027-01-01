import { locales, type Locale } from '$lib/generated/paraglide/runtime.js';
import { applyLocale } from '$lib/shared/i18n.svelte';

export const prerender = true;

// Set the locale of the app based on the URL parameter.
export const load = ({ params }: { params: { locale: Locale } }): void => {
    applyLocale(params.locale);
};

// This function is used by SvelteKit to determine which pages to prerender.
// In this case, we want to prerender a page for each locale of the app.
export function entries(): { locale: Locale }[] {
    return locales.map(locale => ({ locale }));
}
