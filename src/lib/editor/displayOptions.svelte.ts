import type { DisplayMode } from '$lib/pattern/pattern';

/** How the pattern is shown in the editor. In 3D, it can be seen but not edited. */
export type ViewMode = DisplayMode | '3d';

/**
 * How the app is displayed. It does not change when another image is imported.
 * @property isSidebarVisible False to leave more space for the pattern.
 * @property mode How the pattern is displayed.
 */
export class DisplayOptions {
    isSidebarVisible = $state(true);
    mode = $state<ViewMode>('stitches');

    /**
     * How the flat pattern is displayed.
     * @returns The mode, or undefined in 3D, where the pattern cannot be edited.
     */
    get flatMode(): DisplayMode | undefined {
        if (this.mode === '3d') {
            return undefined;
        }
        return this.mode;
    }
}
