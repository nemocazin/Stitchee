import type { DisplayMode } from '$lib/pattern/pattern';

/**
 * How the app is displayed. It does not change when another image is imported.
 * @property isSidebarVisible False to leave more space for the pattern.
 * @property mode How the pattern is displayed.
 */
export class DisplayOptions {
    isSidebarVisible = $state(true);
    mode = $state<DisplayMode>('stitches');
}
