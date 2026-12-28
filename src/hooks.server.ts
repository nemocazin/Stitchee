import type { Handle } from '@sveltejs/kit';
import { baseLocale, isLocale, type Locale } from '$lib/generated/paraglide/runtime';

// This hook is used to set the locale of the app based on the first path segment of the URL.
// During the static generation of each page, the transformPageChunk option
// is used to replace the %paraglide.lang% placeholder in the HTML with the actual locale of the page.
export const handle: Handle = async ({ event, resolve }) => {
    const firstPathSegment = event.url.pathname.split('/')[1] ?? '';

    let locale: Locale = baseLocale;
    if (isLocale(firstPathSegment)) {
        locale = firstPathSegment;
    }

    return await resolve(event, {
        transformPageChunk: ({ html }) => html.replace('%paraglide.lang%', locale),
    });
};
