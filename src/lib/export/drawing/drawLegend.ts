import type { jsPDF } from 'jspdf';
import { getBackgroundColor, type ColorMode } from '../colorMode';
import { LEGEND_COLUMNS, MARGIN, PAGE_WIDTH } from '../pdfLayout';
import { toPdfText } from '../pdfText';
import type { Thread } from '../chart/threads';
import { drawSymbols } from './drawSymbol';
import { LIGHT_TEXT_COLOR, TEXT_COLOR, writeText } from './writeText';
import { getContrastColor } from '$lib/color/color';
import { formatStitchCount } from '$lib/shared/formatStitchCount';
import { m } from '$lib/generated/paraglide/messages.js';

// Position of the legend on the next pages, and size of its rows and columns.
export const NEXT_LEGEND_TOP = 26;
const LEGEND_ROW_HEIGHT = 7.8;
const SWATCH_SIZE = 5.6;
const COLUMN_GAP = 3;

/** Size of the texts next to the color, in points. They are small to fit in the column. */
const DETAIL_FONT_SIZE = 8;

/**
 * Draws the colors of a page of the legend.
 * @param document The PDF.
 * @param threads The colors.
 * @param top The position of the title of the legend.
 * @param colorMode How the PDF is printed.
 */
export function drawLegend(document: jsPDF, threads: Thread[], top: number, colorMode: ColorMode): void {
    document.setFont('helvetica', 'bold');
    document.setFontSize(11);
    document.setTextColor(TEXT_COLOR);
    document.text(toPdfText(m.colors()), MARGIN, top);

    const columnWidth = (PAGE_WIDTH - MARGIN * 2) / LEGEND_COLUMNS;
    for (const [position, { count, dmcNumber, hex, symbol }] of threads.entries()) {
        const x = MARGIN + (position % LEGEND_COLUMNS) * columnWidth;
        const y = top + 4 + Math.floor(position / LEGEND_COLUMNS) * LEGEND_ROW_HEIGHT;
        const backgroundColor = getBackgroundColor(colorMode, hex);
        document.setFillColor(backgroundColor);
        document.setDrawColor(LIGHT_TEXT_COLOR);
        document.setLineWidth(0.15);
        document.rect(x, y, SWATCH_SIZE, SWATCH_SIZE, 'FD');
        drawSymbols(document, symbol, getContrastColor(backgroundColor), [
            { radius: SWATCH_SIZE * 0.29, x: x + SWATCH_SIZE / 2, y: y + SWATCH_SIZE / 2 },
        ]);

        document.setFont('helvetica', 'bold');
        document.setFontSize(9);
        document.setTextColor(TEXT_COLOR);
        document.text(hex, x + SWATCH_SIZE + 2, y + 3.9);
        writeText(document, m.colors_dmc({ number: dmcNumber }), x + SWATCH_SIZE + 18.5, y + 3.9, DETAIL_FONT_SIZE);
        const stitchCount = toPdfText(formatStitchCount(count));
        document.text(stitchCount, x + columnWidth - COLUMN_GAP, y + 3.9, { align: 'right' });
    }
}
