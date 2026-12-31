import { m } from '$lib/generated/paraglide/messages.js';
import { formatNumber } from '$lib/i18n.svelte';

/**
 * Describes a number of stitches.
 * @param count The number of stitches.
 * @returns The text to display.
 */
export function formatStitchCount(count: number): string {
    if (count === 1) {
        return m.colors_stitch();
    }
    return m.colors_stitches({ count: formatNumber(count) });
}
