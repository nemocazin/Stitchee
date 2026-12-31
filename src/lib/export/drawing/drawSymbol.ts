import type { jsPDF } from 'jspdf';
import type { ChartSymbol } from '../chart/chartSymbols';
import { POINT_SIZE } from '../pdfLayout';

/** Height of a capital letter, compared to the size of the font. */
const CAPITAL_HEIGHT = 0.72;

/**
 * Where a symbol is drawn.
 * @property radius Half of its size, in millimeters.
 * @property x The position of its center.
 * @property y The position of its center.
 */
export type SymbolPlace = {
    radius: number;
    x: number;
    y: number;
};

/**
 * Draws the same symbol at several places.
 * @param document The PDF.
 * @param symbol The symbol to draw.
 * @param color The color of the symbol, as #RRGGBB.
 * @param places Where to draw it.
 */
export function drawSymbols(document: jsPDF, symbol: ChartSymbol, color: string, places: SymbolPlace[]): void {
    if ('text' in symbol) {
        document.setFont('helvetica', 'bold');
        document.setTextColor(color);
        for (const { radius, x, y } of places) {
            // A longer text is smaller, to have the same width.
            const height = (radius * 2.2) / Math.max(1, symbol.text.length * 0.8);
            document.setFontSize(height / CAPITAL_HEIGHT / POINT_SIZE);
            document.text(symbol.text, x, y + height / 2, { align: 'center' });
        }
        return;
    }

    let style = 'S';
    if (symbol.isFilled) {
        style = 'F';
    }
    document.setFillColor(color);
    document.setDrawColor(color);
    document.setLineJoin('round');
    const [first = [0, 0], ...otherPoints] = symbol.points;
    for (const { radius, x, y } of places) {
        document.setLineWidth(radius * 0.25);

        // Each line starts from the end of the previous one.
        let previous = first;
        const lines = otherPoints.map(point => {
            const line = [(point[0] - previous[0]) * radius, (point[1] - previous[1]) * radius];
            previous = point;
            return line;
        });
        document.lines(lines, x + first[0] * radius, y + first[1] * radius, [1, 1], style, true);
    }
}
