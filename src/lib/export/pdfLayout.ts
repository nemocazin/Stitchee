import type { CellBounds } from '$lib/pattern/cellBounds';
import type { Fabric } from '$lib/pattern/cellPosition';
import { isInsideShape } from '$lib/pattern/pattern';

// Everything is in millimeters, on A4 paper.
export const PAGE_WIDTH = 210;
export const PAGE_HEIGHT = 297;
export const MARGIN = 12;

/** Size of a point, which is the unit of the size of a font. */
export const POINT_SIZE = 25.4 / 72;

/** Largest size of the map that shows the place of a page in the pattern. It is next to the title of the page. */
export const MAP_SIZE = 14;

/** Position of the top left corner of the grid. There is a space for the numbers of the columns and the rows. */
export const GRID_LEFT = 18;
export const GRID_TOP = 32;

/** Largest number of cells on a page. These are tens, so that the bold lines are at the edges of the pages. */
export const PAGE_COLUMNS = 60;
export const PAGE_ROWS = 80;

// Size of a cell. A pattern that fits on a single page is enlarged.
const MIN_CELL_SIZE = 3;
const MAX_CELL_SIZE = 5;

// Number of colors in the legend, on its first page and on the next ones.
export const LEGEND_COLUMNS = 3;
export const FIRST_LEGEND_ROWS = 12;
export const NEXT_LEGEND_ROWS = 32;

/**
 * How the grid of a pattern is divided into pages.
 * @property cellSize The size of a cell.
 * @property pageColumns The number of pages placed side by side.
 * @property pageRows The number of pages placed one below the other.
 * @property pages The cells of each page, row by row. The pages that are entirely outside of a circle are missing.
 */
export type GridLayout = {
    cellSize: number;
    pageColumns: number;
    pageRows: number;
    pages: CellBounds[];
};

/**
 * Checks if a page contains a part of the fabric.
 * @details It is enough to check its cell that is the closest to the center of the pattern.
 * @param fabric The fabric.
 * @param bounds The cells of the page.
 * @returns False if the page is entirely in a corner around the circle.
 */
function hasFabric({ columns, rows, shape }: Fabric, { bottom, left, right, top }: CellBounds): boolean {
    const column = Math.min(right - 1, Math.max(left, Math.floor(columns / 2)));
    const row = Math.min(bottom - 1, Math.max(top, Math.floor(rows / 2)));
    return isInsideShape(shape, column, row, columns);
}

/**
 * Divides the grid of a pattern into pages.
 * @param fabric The fabric of the pattern.
 * @returns The layout of the grid.
 */
export function getGridLayout(fabric: Fabric): GridLayout {
    const { columns, rows } = fabric;
    const pageColumns = Math.ceil(columns / PAGE_COLUMNS);
    const pageRows = Math.ceil(rows / PAGE_ROWS);

    const pages: CellBounds[] = [];
    for (let top = 0; top < rows; top += PAGE_ROWS) {
        for (let left = 0; left < columns; left += PAGE_COLUMNS) {
            const bounds = {
                bottom: Math.min(rows, top + PAGE_ROWS),
                left,
                right: Math.min(columns, left + PAGE_COLUMNS),
                top,
            };
            if (hasFabric(fabric, bounds)) {
                pages.push(bounds);
            }
        }
    }

    const largestCell = Math.min((PAGE_COLUMNS * MIN_CELL_SIZE) / columns, (PAGE_ROWS * MIN_CELL_SIZE) / rows);
    const cellSize = Math.min(MAX_CELL_SIZE, Math.max(MIN_CELL_SIZE, largestCell));
    return { cellSize, pageColumns, pageRows, pages };
}

/**
 * Divides the colors of the legend into pages.
 * @param items The colors.
 * @returns The colors of each page. There is always a first page, since it also contains the preview.
 */
export function splitLegend<Item>(items: Item[]): Item[][] {
    const firstCount = LEGEND_COLUMNS * FIRST_LEGEND_ROWS;
    const nextCount = LEGEND_COLUMNS * NEXT_LEGEND_ROWS;
    const pages = [items.slice(0, firstCount)];
    for (let start = firstCount; start < items.length; start += nextCount) {
        pages.push(items.slice(start, start + nextCount));
    }
    return pages;
}
