import { redirect } from '@sveltejs/kit';
import { baseLocale } from '$lib/generated/paraglide/runtime';
import { resolve } from '$app/paths';

// This page is used to redirect the user to the default locale
// of the app when they visit the root URL.
export const load = (): void => {
    // eslint-disable-next-line no-restricted-syntax
    throw redirect(307, resolve(`/${baseLocale}`, {}));
};
