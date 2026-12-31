import type { jsPDF } from 'jspdf';
import { getBackgroundColor, getThreadColor, MARK_COLORS, type ColorMode } from '../colorMode';
import { drawSymbols, type SymbolPlace } from './drawSymbol';
import { GRID_LEFT, GRID_TOP } from '../pdfLayout';
import type { Thread } from '../chart/threads';
import { getContrastColor } from '$lib/color/color';
import type { CellBounds } from '$lib/pattern/cellBounds';
import { getCell, isCellInside, type CellPosition } from '$lib/pattern/cellPosition';
import { getStitchWidth, STITCH_LINES } from '$lib/pattern/drawing/drawStitches';
import { EMPTY_CELL, STITCHES, type Pattern, type Stitch } from '$lib/pattern/pattern';

/** Number of cells between two bold lines. */
const BOLD_STEP = 10;

const LINE_COLOR = '#ADADAD';
const BOLD_LINE_COLOR = '#404040';
const OUTSIDE_COLOR = '#E6E6E6';

/** Color around the threads, so that the light ones can be seen on the paper. */
const THREAD_OUTLINE_COLOR = '#606060';

/** Center of the symbol of a diagonal, in a cell whose sides are 1 long. It is next to the thread. */
const DIAGONAL_SYMBOLS: Partial<Record<Stitch, [x: number, y: number]>> = {
    diagonalDown: [0.76, 0.24],
    diagonalUp: [0.24, 0.24],
};

/**
 * A part of the grid, on a page.
 * @property bounds The cells to draw.
 * @property cellSize The size of a cell, in millimeters.
 * @property colorMode How the PDF is printed.
 * @property pattern The pattern that contains them.
 * @property threads The colors of the pattern.
 */
export type GridPage = {
    bounds: CellBounds;
    cellSize: number;
    colorMode: ColorMode;
    pattern: Pattern;
    threads: Thread[];
};

/**
 * Cells of the same row to fill together.
 * @property column The first cell.
 * @property count The number of cells.
 * @property row The row of the cells.
 */
type CellRun = CellPosition & {
    count: number;
};

/** The cells of a color on a page: the crosses, then the other stitches. */
type ThreadCells = {
    crosses: CellPosition[];
    others: (CellPosition & { stitch: Stitch })[];
};

/**
 * Adds a cell to the last run if it is right after it, or starts another one.
 * @details A single rectangle is much lighter than one for each cell.
 * @param runs The runs, which are modified.
 * @param position The position of the cell.
 */
function addToRuns(runs: CellRun[], { column, row }: CellPosition): void {
    const last = runs.at(-1);
    if (last?.row === row && last.column + last.count === column) {
        last.count += 1;
    } else {
        runs.push({ column, count: 1, row });
    }
}

/**
 * Fills some cells.
 * @param document The PDF.
 * @param page The page of the grid.
 * @param cells The cells to fill, row by row.
 * @param color The color, as #RRGGBB.
 */
function fillCells(document: jsPDF, { bounds, cellSize }: GridPage, cells: CellPosition[], color: string): void {
    const runs: CellRun[] = [];
    for (const cell of cells) {
        addToRuns(runs, cell);
    }

    document.setFillColor(color);
    for (const { column, count, row } of runs) {
        const x = GRID_LEFT + (column - bounds.left) * cellSize;
        const y = GRID_TOP + (row - bounds.top) * cellSize;
        document.rect(x, y, count * cellSize, cellSize, 'F');
    }
}

/**
 * Sorts the cells of a page by color.
 * @param page The page of the grid.
 * @returns The cells of each color, in the order of the threads, and the ones around the circle.
 */
function sortCells({ bounds, pattern, threads }: GridPage): { outside: CellPosition[]; threadCells: ThreadCells[] } {
    const threadCells = threads.map((): ThreadCells => ({ crosses: [], others: [] }));
    const cellsByColorIndex = new Map(
        threads.flatMap(({ indexes }, position) => indexes.map(index => [index, threadCells[position]])),
    );

    const outside: CellPosition[] = [];
    for (let row = bounds.top; row < bounds.bottom; row += 1) {
        for (let column = bounds.left; column < bounds.right; column += 1) {
            const cell = getCell({ column, row }, pattern.columns);
            const stitchCode = pattern.stitchCodes[cell] ?? EMPTY_CELL;
            const stitch = STITCHES[stitchCode - 1];
            const cells = cellsByColorIndex.get(pattern.colorIndexes[cell] ?? 0);
            if (!isCellInside(pattern, cell)) {
                outside.push({ column, row });
            } else if (stitch === 'cross') {
                cells?.crosses.push({ column, row });
            } else if (stitch) {
                cells?.others.push({ column, row, stitch });
            }
        }
    }
    return { outside, threadCells };
}

/**
 * Draws the lines between the cells, and the numbers of the bold ones.
 * @param document The PDF.
 * @param page The page of the grid.
 */
function drawLines(document: jsPDF, { bounds, cellSize, pattern }: GridPage): void {
    const { bottom, left, right, top } = bounds;
    const gridRight = GRID_LEFT + (right - left) * cellSize;
    const gridBottom = GRID_TOP + (bottom - top) * cellSize;

    document.setFont('helvetica', 'normal');
    document.setFontSize(7);
    document.setTextColor(BOLD_LINE_COLOR);

    // The bold lines are drawn last, so that the thin ones do not cross them.
    for (const isBold of [false, true]) {
        document.setDrawColor(LINE_COLOR);
        document.setLineWidth(0.1);
        if (isBold) {
            document.setDrawColor(BOLD_LINE_COLOR);
            document.setLineWidth(0.3);
        }

        for (let column = left; column <= right; column += 1) {
            const isEdge = column === 0 || column === pattern.columns;
            if ((column % BOLD_STEP === 0 || isEdge) === isBold) {
                const x = GRID_LEFT + (column - left) * cellSize;
                document.line(x, GRID_TOP, x, gridBottom);
                if (isBold && column > 0) {
                    document.text(String(column), x, GRID_TOP - 1.5, { align: 'center' });
                }
            }
        }
        for (let row = top; row <= bottom; row += 1) {
            const isEdge = row === 0 || row === pattern.rows;
            if ((row % BOLD_STEP === 0 || isEdge) === isBold) {
                const y = GRID_TOP + (row - top) * cellSize;
                document.line(GRID_LEFT, y, gridRight, y);
                if (isBold && row > 0) {
                    document.text(String(row), GRID_LEFT - 1.5, y + 0.9, { align: 'right' });
                }
            }
        }
    }
}

/**
 * Draws small triangles on the right and at the bottom of the grid, which point to the center of the pattern.
 * @details The first stitch is usually made there.
 * @param document The PDF.
 * @param page The page of the grid.
 */
function drawCenterMarks(document: jsPDF, { bounds, cellSize, colorMode, pattern }: GridPage): void {
    const { bottom, left, right, top } = bounds;
    const centerColumn = pattern.columns / 2;
    const centerRow = pattern.rows / 2;
    document.setFillColor(MARK_COLORS[colorMode].accent);
    if (centerColumn >= left && centerColumn <= right) {
        const x = GRID_LEFT + (centerColumn - left) * cellSize;
        const y = GRID_TOP + (bottom - top) * cellSize + 0.5;
        document.triangle(x, y, x - 1.2, y + 2, x + 1.2, y + 2, 'F');
    }
    if (centerRow >= top && centerRow <= bottom) {
        const x = GRID_LEFT + (right - left) * cellSize + 0.5;
        const y = GRID_TOP + (centerRow - top) * cellSize;
        document.triangle(x, y, x + 2, y - 1.2, x + 2, y + 1.2, 'F');
    }
}

/**
 * Draws the threads of the stitches that are not crosses, with a small symbol next to them.
 * @param document The PDF.
 * @param page The page of the grid.
 * @param thread The color of the stitches.
 * @param cells The stitches to draw.
 */
function drawThreads(document: jsPDF, page: GridPage, thread: Thread, cells: ThreadCells['others']): void {
    const { bounds, cellSize, colorMode } = page;
    const symbolPlaces: SymbolPlace[] = [];
    document.setLineCap('butt');
    for (const { column, row, stitch } of cells) {
        const x = GRID_LEFT + (column - bounds.left) * cellSize;
        const y = GRID_TOP + (row - bounds.top) * cellSize;
        const width = getStitchWidth(stitch) * cellSize;
        const outline = Math.min(0.1, width / 4);
        for (const [color, lineWidth] of [
            [THREAD_OUTLINE_COLOR, width],
            [getThreadColor(colorMode, thread.hex), width - outline * 2],
        ] as const) {
            document.setDrawColor(color);
            document.setLineWidth(lineWidth);
            for (const { end, start } of STITCH_LINES[stitch]) {
                document.line(
                    x + start[0] * cellSize,
                    y + start[1] * cellSize,
                    x + end[0] * cellSize,
                    y + end[1] * cellSize,
                );
            }
        }

        const [symbolX, symbolY] = DIAGONAL_SYMBOLS[stitch] ?? [0.5, 0.5];
        symbolPlaces.push({ radius: cellSize * 0.16, x: x + symbolX * cellSize, y: y + symbolY * cellSize });
    }
    drawSymbols(document, thread.symbol, '#000000', symbolPlaces);
}

/**
 * Draws a part of the grid: each cross is a square with the symbol of its color.
 * @details In black and white, the squares stay empty behind the symbols.
 * @param document The PDF, whose current page is empty.
 * @param page The page of the grid.
 */
export function drawGrid(document: jsPDF, page: GridPage): void {
    const { bounds, cellSize, colorMode, threads } = page;
    const { outside, threadCells } = sortCells(page);

    // The lines are above the colors, but below the threads and the symbols.
    fillCells(document, page, outside, OUTSIDE_COLOR);
    if (colorMode === 'color') {
        for (const [position, { hex }] of threads.entries()) {
            fillCells(document, page, threadCells[position]?.crosses ?? [], hex);
        }
    }
    drawLines(document, page);
    drawCenterMarks(document, page);

    for (const [position, thread] of threads.entries()) {
        const { crosses = [], others = [] } = threadCells[position] ?? {};
        const places = crosses.map(({ column, row }) => ({
            radius: cellSize * 0.29,
            x: GRID_LEFT + (column - bounds.left + 0.5) * cellSize,
            y: GRID_TOP + (row - bounds.top + 0.5) * cellSize,
        }));
        const symbolColor = getContrastColor(getBackgroundColor(colorMode, thread.hex));
        drawSymbols(document, thread.symbol, symbolColor, places);
        drawThreads(document, page, thread, others);
    }
}
