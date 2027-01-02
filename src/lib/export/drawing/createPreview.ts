import type { ColorMode } from '../colorMode';
import { createPatternImages } from '$lib/pattern/drawing/createPatternImages';
import { drawPattern } from '$lib/pattern/drawing/drawPattern';
import { getFrameColor } from '$lib/pattern/drawing/fabricColors';
import type { Pattern } from '$lib/pattern/pattern';

/** Longest side of the preview, in pixels. It is printed on a part of a page only. */
const PREVIEW_SIZE = 1600;

/** Number of pixels of the preview for each pixel of the view, so that the frame is not too thin. */
const PIXEL_RATIO = 2;

/** Space around the pattern for its frame. */
const FRAME_MARGIN = 12;

/**
 * The image of a whole pattern. The sizes are in pixels of the image.
 * @property canvas The image.
 * @property cell The size of a cell.
 * @property margin The space around the grid.
 */
export type Preview = {
    canvas: HTMLCanvasElement;
    cell: number;
    margin: number;
};

/**
 * Draws the whole pattern as it is in the editor.
 * @param pattern The pattern.
 * @param colorMode How the PDF is printed.
 * @returns The image, on a white background.
 */
export function createPreview(pattern: Pattern, colorMode: ColorMode): Preview {
    const { columns, rows } = pattern;
    const cell = (PREVIEW_SIZE / PIXEL_RATIO - FRAME_MARGIN * 2) / Math.max(columns, rows);
    const view = {
        cell,
        displayMode: 'stitches' as const,
        frameColor: getFrameColor('light'),
        height: rows * cell + FRAME_MARGIN * 2,
        pixelRatio: PIXEL_RATIO,
        width: columns * cell + FRAME_MARGIN * 2,
        x: FRAME_MARGIN,
        y: FRAME_MARGIN,
    };
    const canvas = document.createElement('canvas');
    drawPattern(canvas, pattern, createPatternImages(pattern), view, new Path2D());

    // The image is not transparent in the PDF.
    const context = canvas.getContext('2d');
    if (context) {
        context.resetTransform();
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);

        // Black has no saturation, so this only keeps the grays.
        if (colorMode === 'blackAndWhite') {
            context.globalCompositeOperation = 'saturation';
            context.fillStyle = 'black';
            context.fillRect(0, 0, canvas.width, canvas.height);
        }
    }
    return { canvas, cell: cell * PIXEL_RATIO, margin: FRAME_MARGIN * PIXEL_RATIO };
}
