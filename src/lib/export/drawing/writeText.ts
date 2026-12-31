import type { jsPDF } from 'jspdf';
import { MAP_SIZE, MARGIN, PAGE_WIDTH } from '../pdfLayout';
import { toPdfText } from '../pdfText';

export const TEXT_COLOR = '#2B2B2B';
export const LIGHT_TEXT_COLOR = '#707070';

/**
 * Shortens a text that is too long.
 * @param document The PDF, with the font of the text.
 * @param text The text.
 * @param maxWidth The available width, in millimeters.
 * @returns The text to write, which ends with an ellipsis if it is shortened.
 */
export function fitText(document: jsPDF, text: string, maxWidth: number): string {
    const pdfText = toPdfText(text);
    if (document.getTextWidth(pdfText) <= maxWidth) {
        return pdfText;
    }

    let length = pdfText.length - 1;
    while (length > 0 && document.getTextWidth(`${pdfText.slice(0, length)}…`) > maxWidth) {
        length -= 1;
    }
    return `${pdfText.slice(0, length)}…`;
}

/**
 * Writes the title of a page.
 * @param document The PDF.
 * @param text The title.
 * @param fontSize The size of the text, in points.
 */
export function writeTitle(document: jsPDF, text: string, fontSize: number): void {
    document.setFont('helvetica', 'bold');
    document.setFontSize(fontSize);
    document.setTextColor(TEXT_COLOR);

    // The map of the grid can be on the right.
    document.text(fitText(document, text, PAGE_WIDTH - MARGIN * 2 - MAP_SIZE), MARGIN, 20);
}

/**
 * Writes a normal text.
 * @param document The PDF.
 * @param text The text.
 * @param x The position of its left side.
 * @param y The position of its baseline.
 * @param fontSize The size of the text, in points.
 */
export function writeText(document: jsPDF, text: string, x: number, y: number, fontSize = 9): void {
    document.setFont('helvetica', 'normal');
    document.setFontSize(fontSize);
    document.setTextColor(LIGHT_TEXT_COLOR);
    document.text(toPdfText(text), x, y);
}
