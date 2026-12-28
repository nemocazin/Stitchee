import type { DisplayMode, Pattern } from '../pattern';

/**
 * The view in which a pattern is drawn. Everything is in CSS pixels.
 * @property cell The size of a stitch.
 * @property displayMode How the pattern is displayed.
 * @property height The height of the view.
 * @property pixelRatio The number of device pixels per CSS pixel.
 * @property width The width of the view.
 * @property x The position of the left side of the pattern.
 * @property y The position of the top side of the pattern.
 */
export type PatternView = {
    cell: number;
    displayMode: DisplayMode;
    height: number;
    pixelRatio: number;
    width: number;
    x: number;
    y: number;
};

/**
 * Range of the stitches that are in the view.
 * @property bottom The row after the last visible one.
 * @property left The first visible column.
 * @property right The column after the last visible one.
 * @property top The first visible row.
 */
export type VisibleStitches = {
    bottom: number;
    left: number;
    right: number;
    top: number;
};

/**
 * Finds the stitches that are in the view, so that the others are not drawn.
 * @param pattern The pattern to draw.
 * @param view The view in which the pattern is drawn.
 * @returns The range of the visible stitches. It is empty if the pattern is outside of the view.
 */
export function getVisibleStitches(pattern: Pattern, view: PatternView): VisibleStitches {
    return {
        bottom: Math.min(pattern.rows, Math.ceil((view.height - view.y) / view.cell)),
        left: Math.max(0, Math.floor(-view.x / view.cell)),
        right: Math.min(pattern.columns, Math.ceil((view.width - view.x) / view.cell)),
        top: Math.max(0, Math.floor(-view.y / view.cell)),
    };
}
