import type { StitchLayer } from './createPatternImages';
import type { Stitch } from '../pattern';
import type { PatternView, VisibleStitches } from './patternView';

/** Size of the largest stencil, in device pixels. It is enlarged for larger stitches. */
const MAX_STENCIL_SIZE = 256;

/**
 * A straight line of thread, in a cell whose sides are 1 long.
 * @property end The position of the end of the line.
 * @property start The position of the start of the line.
 */
export type ThreadLine = {
    end: [x: number, y: number];
    start: [x: number, y: number];
};

// Diagonals do not reach the corners of the cell, so that crosses do not touch.
const DIAGONAL_WIDTH = 0.3;
const DIAGONAL_DOWN: ThreadLine = { end: [0.8, 0.8], start: [0.2, 0.2] };
const DIAGONAL_UP: ThreadLine = { end: [0.8, 0.2], start: [0.2, 0.8] };

// Edges take the whole side of the cell, so that they form a continuous line with the next cells.
const EDGE_WIDTH = 0.2;
const TOP_EDGE: ThreadLine = { end: [1, 0.1], start: [0, 0.1] };
const RIGHT_EDGE: ThreadLine = { end: [0.9, 1], start: [0.9, 0] };
const BOTTOM_EDGE: ThreadLine = { end: [1, 0.9], start: [0, 0.9] };
const LEFT_EDGE: ThreadLine = { end: [0.1, 1], start: [0.1, 0] };

/** Lines of thread of each stitch. */
export const STITCH_LINES: Record<Stitch, ThreadLine[]> = {
    bottom: [BOTTOM_EDGE],
    bottomLeft: [BOTTOM_EDGE, LEFT_EDGE],
    bottomRight: [BOTTOM_EDGE, RIGHT_EDGE],
    cross: [DIAGONAL_DOWN, DIAGONAL_UP],
    diagonalDown: [DIAGONAL_DOWN],
    diagonalUp: [DIAGONAL_UP],
    left: [LEFT_EDGE],
    right: [RIGHT_EDGE],
    top: [TOP_EDGE],
    topLeft: [TOP_EDGE, LEFT_EDGE],
    topRight: [TOP_EDGE, RIGHT_EDGE],
};

/**
 * Checks if a stitch only has diagonal lines.
 * @param stitch The stitch to check.
 * @returns True for a cross or a diagonal, false for an edge.
 */
function isDiagonalStitch(stitch: Stitch): boolean {
    return stitch === 'cross' || stitch === 'diagonalDown' || stitch === 'diagonalUp';
}

/**
 * Gives the thickness of the thread of a stitch.
 * @param stitch The stitch.
 * @returns The thickness, in a cell whose sides are 1 long.
 */
export function getStitchWidth(stitch: Stitch): number {
    if (isDiagonalStitch(stitch)) {
        return DIAGONAL_WIDTH;
    }
    return EDGE_WIDTH;
}

/**
 * Creates the image of a single stitch.
 * @param stitch The stitch to draw.
 * @param size The size of the stitch, in device pixels.
 * @returns The image of the stitch.
 */
function createStencil(stitch: Stitch, size: number): OffscreenCanvas {
    const stencil = new OffscreenCanvas(size, size);
    const context = stencil.getContext('2d');
    if (!context) {
        return stencil;
    }

    context.scale(size, size);
    context.lineWidth = getStitchWidth(stitch);
    if (isDiagonalStitch(stitch)) {
        context.lineCap = 'round';
    }

    for (const { end, start } of STITCH_LINES[stitch]) {
        context.moveTo(...start);
        context.lineTo(...end);
    }
    context.stroke();
    return stencil;
}

/**
 * Draws the visible cells as full squares.
 * @param context The context to draw on.
 * @param source The colors of the cells, with one pixel per cell.
 * @param view The view in which the pattern is drawn.
 * @param visible The range of the visible stitches.
 */
export function drawSquares(
    context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    source: OffscreenCanvas,
    view: PatternView,
    visible: VisibleStitches,
): void {
    const columns = visible.right - visible.left;
    const rows = visible.bottom - visible.top;

    // Smooth the squares only when several of them share a pixel, otherwise they would blend together.
    context.imageSmoothingEnabled = view.cell * view.pixelRatio < 1;
    context.imageSmoothingQuality = 'high';
    context.drawImage(
        source,
        visible.left,
        visible.top,
        columns,
        rows,
        view.x + visible.left * view.cell,
        view.y + visible.top * view.cell,
        columns * view.cell,
        rows * view.cell,
    );
}

/**
 * Draws the visible cells that are made with the same stitch.
 * @details Each cell is first drawn as a square, then a repeated stencil cuts all the squares into stitches at once:
 * this takes the same time however many stitches and colors there are.
 * @param context The context to draw on, which is cleared first.
 * @param layer The cells to draw.
 * @param view The view in which the pattern is drawn.
 * @param visible The range of the visible stitches.
 */
function drawStitchLayer(
    context: OffscreenCanvasRenderingContext2D,
    layer: StitchLayer,
    view: PatternView,
    visible: VisibleStitches,
): void {
    context.globalCompositeOperation = 'source-over';
    context.clearRect(0, 0, view.width, view.height);
    drawSquares(context, layer.canvas, view, visible);

    // Create a stencil repeated on each cell.
    const stencilSize = Math.min(MAX_STENCIL_SIZE, Math.ceil(view.cell * view.pixelRatio));
    const stencil = context.createPattern(createStencil(layer.stitch, stencilSize), 'repeat');
    if (!stencil) {
        return;
    }
    stencil.setTransform(new DOMMatrix().translate(view.x, view.y).scale(view.cell / stencilSize));

    // Keep only the parts of the squares that are under the stitches.
    context.imageSmoothingEnabled = true;
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = stencil;
    context.fillRect(0, 0, view.width, view.height);
}

/**
 * Draws all the visible stitches.
 * @param context The context to draw on.
 * @param layers The cells to draw, separated by stitch.
 * @param view The view in which the pattern is drawn.
 * @param visible The range of the visible stitches.
 */
export function drawStitches(
    context: CanvasRenderingContext2D,
    layers: StitchLayer[],
    view: PatternView,
    visible: VisibleStitches,
): void {
    // Each type of stitch is drawn on a separate canvas, since the stencil would also cut what is already drawn.
    const layerCanvas = new OffscreenCanvas(context.canvas.width, context.canvas.height);
    const layerContext = layerCanvas.getContext('2d');
    if (!layerContext) {
        return;
    }
    layerContext.scale(view.pixelRatio, view.pixelRatio);

    for (const layer of layers) {
        drawStitchLayer(layerContext, layer, view, visible);
        context.drawImage(layerCanvas, 0, 0, view.width, view.height);
    }
}
