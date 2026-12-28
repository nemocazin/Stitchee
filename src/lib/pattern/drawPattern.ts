import type { DisplayMode, Pattern, Stitch, StitchLayer } from './pattern';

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

/** Size of the largest stencil, in device pixels. It is enlarged for larger stitches. */
const MAX_STENCIL_SIZE = 256;

/**
 * A straight line of thread, in a cell whose sides are 1 long.
 * @property end The position of the end of the line.
 * @property start The position of the start of the line.
 */
type ThreadLine = {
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
const STITCH_LINES: Record<Stitch, ThreadLine[]> = {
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
 * Checks if a stitch only has diagonal lines.
 * @param stitch The stitch to check.
 * @returns True for a cross or a diagonal, false for an edge.
 */
function isDiagonalStitch(stitch: Stitch): boolean {
    return stitch === 'cross' || stitch === 'diagonalDown' || stitch === 'diagonalUp';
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
    if (isDiagonalStitch(stitch)) {
        context.lineWidth = DIAGONAL_WIDTH;
        context.lineCap = 'round';
    } else {
        context.lineWidth = EDGE_WIDTH;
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
function drawSquares(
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
 * @param pattern The pattern to draw.
 * @param view The view in which the pattern is drawn.
 * @param visible The range of the visible stitches.
 */
function drawStitches(
    context: CanvasRenderingContext2D,
    pattern: Pattern,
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

    for (const layer of pattern.layers) {
        drawStitchLayer(layerContext, layer, view, visible);
        context.drawImage(layerCanvas, 0, 0, view.width, view.height);
    }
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

    // Draw the cells. Stitches that are too small to be recognized are drawn as squares.
    const areStitchesVisible = view.cell * view.pixelRatio >= MIN_STITCH_SIZE;
    if (view.displayMode === 'stitches' && areStitchesVisible) {
        drawStitches(context, pattern, view, visible);
    } else {
        drawSquares(context, pattern.canvas, view, visible);
    }

    // Draw the frame around the fabric, so that it does not hide the stitches along the edges.
    traceFabric(context, pattern, view, FRAME_WIDTH / 2);
    context.strokeStyle = FRAME_COLOR;
    context.lineWidth = FRAME_WIDTH;
    context.lineJoin = 'round';
    context.stroke();
}
