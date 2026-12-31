import type { jsPDF } from 'jspdf';
import { MARK_COLORS, type ColorMode } from '../colorMode';
import { MAP_SIZE, MARGIN, PAGE_COLUMNS, PAGE_ROWS, PAGE_WIDTH, type GridLayout } from '../pdfLayout';
import { LIGHT_TEXT_COLOR } from './writeText';
import type { CellBounds } from '$lib/pattern/cellBounds';

/** Position of the top of the map, in millimeters. */
const MAP_TOP = 8;

/**
 * Draws a small map of the pages of the grid, in the top right corner of the page.
 * @param document The PDF.
 * @param layout The layout of the grid.
 * @param current The cells of the current page.
 * @param colorMode How the PDF is printed.
 */
export function drawMap(
    document: jsPDF,
    { pageColumns, pageRows, pages }: GridLayout,
    current: CellBounds,
    colorMode: ColorMode,
): void {
    // Each page of the map is as high as a page of the grid, compared to its width.
    const width = Math.min(MAP_SIZE / pageColumns, ((MAP_SIZE / pageRows) * 3) / 4);
    const height = (width * 4) / 3;
    const mapLeft = PAGE_WIDTH - MARGIN - width * pageColumns;

    /**
     * Adds a page of the grid to the map.
     * @param bounds The cells of the page.
     * @param style `F` to fill it, or `S` to draw its edges.
     */
    const drawPage = ({ left, top }: CellBounds, style: 'F' | 'S'): void => {
        document.rect(
            mapLeft + (left / PAGE_COLUMNS) * width,
            MAP_TOP + (top / PAGE_ROWS) * height,
            width,
            height,
            style,
        );
    };

    document.setFillColor(MARK_COLORS[colorMode].map);
    drawPage(current, 'F');
    document.setDrawColor(LIGHT_TEXT_COLOR);
    document.setLineWidth(0.15);
    for (const page of pages) {
        drawPage(page, 'S');
    }
}
