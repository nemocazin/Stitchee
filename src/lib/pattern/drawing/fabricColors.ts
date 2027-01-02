// The fabric keeps the same color in dark mode and in 3D, so that threads always look the same.
export const FABRIC_COLOR = '#fffdfb';

/**
 * Colors of the frame around the fabric.
 * @details They are the same as `--selected` in `app.css`, in a format that Three.js can read. A test compares them.
 */
const FRAME_COLORS = { dark: '#812744', light: '#fac3cf' };

/**
 * Gives the color of the frame, which is the same as the one of the selected tool.
 * @param theme The theme of the app, or undefined if it is not known yet.
 * @returns The color, as #RRGGBB.
 */
export function getFrameColor(theme: keyof typeof FRAME_COLORS | undefined): string {
    return FRAME_COLORS[theme ?? 'light'];
}
