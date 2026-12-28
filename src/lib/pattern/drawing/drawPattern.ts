import type { PatternImages } from './createPatternImages';
import { drawSquares, drawStitches } from './drawStitches';
import type { Pattern } from '../pattern';
import { getVisibleStitches, type PatternView, type VisibleStitches } from './patternView';
import { drawSelectionOutline } from './selectionOutline';

// The fabric keeps the same colors in dark mode, so that threads always look the same.
const FABRIC_COLOR = '#fffdfb';
const GRID_COLOR = 'rgb(120 70 85 / 0.14)';
const GRID_BOLD_COLOR = 'rgb(120 70 85 / 0.38)';
const FRAME_COLOR = '#e3a5b3';

/** Width of the frame around the fabric, in CSS pixels. */
const FRAME_WIDTH = 10;

/** Number of stitches between two bold lines of the grid. */
const BOLD_GRID_STEP = 10;

/** Grid lines closer than this are not drawn, in CSS pixels. */
const MIN_GRID_SPACING = 5;

/** Below this size in device pixels, a stitch cannot be told apart from a square. */
const MIN_STITCH_SIZE = 4;

/**
 * Traces the shape of the fabric, without drawing it.
 * @param context The context to draw on.
 * @param pattern The pattern to draw.
 * @param view The view in which the pattern is drawn.
 * @param margin The space to add around the fabric, in CSS pixels.
 */
function traceFabric(context: CanvasRenderingContext2D, pattern: Pattern, view: PatternView, margin = 0): void {
    const width = pattern.columns * view.cell;
    const height = pattern.rows * view.cell;

    context.beginPath();
    if (pattern.shape === 'circle') {
        context.arc(view.x + width / 2, view.y + height / 2, width / 2 + margin, 0, Math.PI * 2);
    } else {
        context.rect(view.x - margin, view.y - margin, width + margin * 2, height + margin * 2);
    }
}

/**
 * Draws the lines of the grid that are in the view.
 * @param context The context to draw on.
 * @param view The view in which the pattern is drawn.
 * @param visible The range of the visible stitches.
 * @param step The number of stitches between two lines.
 * @param color The color of the lines.
 */
function drawGridLines(
    context: CanvasRenderingContext2D,
    view: PatternView,
    visible: VisibleStitches,
    step: number,
    color: string,
): void {
    // Lines that are too close would hide the stitches.
    if (step * view.cell < MIN_GRID_SPACING) {
        return;
    }

    const top = view.y + visible.top * view.cell;
    const bottom = view.y + visible.bottom * view.cell;
    const left = view.x + visible.left * view.cell;
    const right = view.x + visible.right * view.cell;

    context.strokeStyle = color;
    context.lineWidth = 1;
    context.beginPath();

    // Vertical lines.
    for (let column = Math.ceil(visible.left / step) * step; column <= visible.right; column += step) {
        context.moveTo(view.x + column * view.cell, top);
        context.lineTo(view.x + column * view.cell, bottom);
    }

    // Horizontal lines.
    for (let row = Math.ceil(visible.top / step) * step; row <= visible.bottom; row += step) {
        context.moveTo(left, view.y + row * view.cell);
        context.lineTo(right, view.y + row * view.cell);
    }
    context.stroke();
}

/**
 * Draws a pattern on a canvas, which is resized to the size of the view.
 * @param canvas The canvas to draw on.
 * @param pattern The pattern to draw.
 * @param images The images of this pattern.
 * @param view The view in which the pattern is drawn.
 * @param selectionOutline The outline of the selected cells, one unit being the size of a cell.
 */
export function drawPattern(
    canvas: HTMLCanvasElement,
    pattern: Pattern,
    images: PatternImages,
    view: PatternView,
    selectionOutline: Path2D,
): void {
    const context = canvas.getContext('2d');
    const width = Math.round(view.width * view.pixelRatio);
    const height = Math.round(view.height * view.pixelRatio);
    if (!context || width === 0 || height === 0) {
        return;
    }

    // Setting the size also clears the canvas.
    canvas.width = width;
    canvas.height = height;
    context.scale(view.pixelRatio, view.pixelRatio);

    const visible = getVisibleStitches(pattern, view);
    if (visible.right <= visible.left || visible.bottom <= visible.top) {
        return;
    }

    // Draw the fabric, then the grid inside of it.
    context.save();
    traceFabric(context, pattern, view);
    context.fillStyle = FABRIC_COLOR;
    context.fill();
    context.clip();
    drawGridLines(context, view, visible, 1, GRID_COLOR);
    drawGridLines(context, view, visible, BOLD_GRID_STEP, GRID_BOLD_COLOR);
    context.restore();

    // Draw the cells. Stitches that are too small to be recognized are drawn as squares.
    const areStitchesVisible = view.cell * view.pixelRatio >= MIN_STITCH_SIZE;
    if (view.displayMode === 'stitches' && areStitchesVisible) {
        drawStitches(context, images.layers, view, visible);
    } else {
        drawSquares(context, images.canvas, view, visible);
    }

    // Draw the frame around the fabric, so that it does not hide the stitches along the edges.
    traceFabric(context, pattern, view, FRAME_WIDTH / 2);
    context.strokeStyle = FRAME_COLOR;
    context.lineWidth = FRAME_WIDTH;
    context.lineJoin = 'round';
    context.stroke();

    drawSelectionOutline(context, selectionOutline, view);
}
