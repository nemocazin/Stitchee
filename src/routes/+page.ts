import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { getSavedLocale } from '$lib/shared/i18n.svelte';

// The saved language is only known by the browser.
export const ssr = false;

// This page is used to redirect the user to the last language
// they have chosen when they visit the root URL.
export const load = (): void => {
    // eslint-disable-next-line no-restricted-syntax
    throw redirect(307, resolve('/[locale]', { locale: getSavedLocale() }));
};
