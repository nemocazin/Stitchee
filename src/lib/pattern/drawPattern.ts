import type { Pattern } from './pattern';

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

/** Below this size in device pixels, a cross cannot be told apart from a square. */
const MIN_CROSS_SIZE = 4;

/** Size of the largest cross stencil, in device pixels. It is enlarged for larger stitches. */
const MAX_STENCIL_SIZE = 256;

/**
 * The view in which a pattern is drawn. Everything is in CSS pixels.
 * @property cell The size of a stitch.
 * @property height The height of the view.
 * @property pixelRatio The number of device pixels per CSS pixel.
 * @property width The width of the view.
 * @property x The position of the left side of the pattern.
 * @property y The position of the top side of the pattern.
 */
export type PatternView = {
    cell: number;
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
type VisibleStitches = {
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
function getVisibleStitches(pattern: Pattern, view: PatternView): VisibleStitches {
    return {
        bottom: Math.min(pattern.rows, Math.ceil((view.height - view.y) / view.cell)),
        left: Math.max(0, Math.floor(-view.x / view.cell)),
        right: Math.min(pattern.columns, Math.ceil((view.width - view.x) / view.cell)),
        top: Math.max(0, Math.floor(-view.y / view.cell)),
    };
}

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
 * Creates the image of a single cross.
 * @param size The size of the cross, in device pixels.
 * @returns The image of the cross.
 */
function createCrossStencil(size: number): OffscreenCanvas {
    const stencil = new OffscreenCanvas(size, size);
    const context = stencil.getContext('2d');
    if (context) {
        // Leave some space on each side, so that crosses do not touch.
        const start = size * 0.2;
        const end = size * 0.8;
        context.lineWidth = size * 0.3;
        context.lineCap = 'round';

        // Draw the two diagonals.
        context.moveTo(start, start);
        context.lineTo(end, end);
        context.moveTo(end, start);
        context.lineTo(start, end);
        context.stroke();
    }
    return stencil;
}

/**
 * Draws the visible stitches on a separate layer.
 * @details Each stitch is first drawn as a square, then a repeated stencil cuts all the squares into crosses at once:
 * this takes the same time however many stitches and colors there are.
 * @param layer The canvas to draw on, which must be empty and have the size of the view in device pixels.
 * @param pattern The pattern to draw.
 * @param view The view in which the pattern is drawn.
 * @param visible The range of the visible stitches.
 */
function drawStitches(layer: OffscreenCanvas, pattern: Pattern, view: PatternView, visible: VisibleStitches): void {
    const context = layer.getContext('2d');
    if (!context) {
        return;
    }

    // Convert the view to device pixels.
    const cell = view.cell * view.pixelRatio;
    const x = view.x * view.pixelRatio;
    const y = view.y * view.pixelRatio;

    const columns = visible.right - visible.left;
    const rows = visible.bottom - visible.top;

    // Draw the squares. Smooth them only when several stitches share a pixel, otherwise they would blend together.
    context.imageSmoothingEnabled = cell < 1;
    context.imageSmoothingQuality = 'high';
    context.drawImage(
        pattern.canvas,
        visible.left,
        visible.top,
        columns,
        rows,
        x + visible.left * cell,
        y + visible.top * cell,
        columns * cell,
        rows * cell,
    );

    if (cell < MIN_CROSS_SIZE) {
        return;
    }

    // Create a stencil repeated on each stitch.
    const stencilSize = Math.min(MAX_STENCIL_SIZE, Math.ceil(cell));
    const stencil = context.createPattern(createCrossStencil(stencilSize), 'repeat');
    if (!stencil) {
        return;
    }
    stencil.setTransform(new DOMMatrix().translate(x, y).scale(cell / stencilSize));

    // Keep only the parts of the squares that are under the crosses.
    context.imageSmoothingEnabled = true;
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = stencil;
    context.fillRect(0, 0, layer.width, layer.height);
}

/**
 * Draws a pattern on a canvas, which is resized to the size of the view.
 * @param canvas The canvas to draw on.
 * @param pattern The pattern to draw.
 * @param view The view in which the pattern is drawn.
 */
export function drawPattern(canvas: HTMLCanvasElement, pattern: Pattern, view: PatternView): void {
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

    // Draw the stitches.
    const layer = new OffscreenCanvas(width, height);
    drawStitches(layer, pattern, view, visible);
    context.drawImage(layer, 0, 0, view.width, view.height);

    // Draw the frame around the fabric, so that it does not hide the stitches along the edges.
    traceFabric(context, pattern, view, FRAME_WIDTH / 2);
    context.strokeStyle = FRAME_COLOR;
    context.lineWidth = FRAME_WIDTH;
    context.lineJoin = 'round';
    context.stroke();
}
