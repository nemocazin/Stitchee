import type { jsPDF } from 'jspdf';
import { MARK_COLORS, type ColorMode } from '../colorMode';
import { createPreview, type Preview } from './createPreview';
import { getGridLayout, MARGIN, PAGE_WIDTH, POINT_SIZE, type GridLayout } from '../pdfLayout';
import { TEXT_COLOR, writeText } from './writeText';
import { m } from '$lib/generated/paraglide/messages.js';
import type { Pattern } from '$lib/pattern/pattern';

// Position and largest size of the previews, in millimeters.
const PREVIEW_TOP = 48;
const PREVIEW_HEIGHT = 124;
const PREVIEW_WIDTH = PAGE_WIDTH - MARGIN * 2;
const PREVIEW_GAP = 6;

/** Largest radius of the disk behind the number of a part, in millimeters. */
const MAX_NUMBER_RADIUS = 4.5;

/**
 * Where to draw a preview.
 * @property left The position of its left side, in millimeters.
 * @property scale The size of a pixel of the image, in millimeters.
 */
type PreviewPlace = {
    left: number;
    scale: number;
};

/**
 * Draws the image of the whole pattern.
 * @param document The PDF.
 * @param preview The image.
 * @param place Where to draw it.
 */
function drawImage(document: jsPDF, { canvas }: Preview, { left, scale }: PreviewPlace): void {
    document.addImage({
        // The same image is only saved once in the file.
        alias: 'preview',
        format: 'JPEG',
        height: canvas.height * scale,
        imageData: canvas.toDataURL('image/jpeg', 0.92),
        width: canvas.width * scale,
        x: left,
        y: PREVIEW_TOP,
    });
}

/**
 * Draws the edges and the number of each page of the grid over the preview.
 * @param document The PDF.
 * @param preview The image, already drawn.
 * @param place Where it is drawn.
 * @param layout The layout of the grid.
 * @param colorMode How the PDF is printed.
 */
function drawParts(
    document: jsPDF,
    preview: Preview,
    { left, scale }: PreviewPlace,
    { pages }: GridLayout,
    colorMode: ColorMode,
): void {
    const cell = preview.cell * scale;
    const gridLeft = left + preview.margin * scale;
    const gridTop = PREVIEW_TOP + preview.margin * scale;

    // The first part is the largest one. All the numbers have the same size, and the longest one fits in its disk.
    const largestWidth = ((pages[0]?.right ?? 0) - (pages[0]?.left ?? 0)) * cell;
    const radius = Math.min(MAX_NUMBER_RADIUS, largestWidth * 0.36);
    const digitCount = Math.max(2, String(pages.length).length);

    // The lines are thinner when the parts are small, so that the pattern stays visible.
    document.setDrawColor(MARK_COLORS[colorMode].accent);
    document.setLineWidth(radius * 0.09);
    for (const { bottom, left: partLeft, right, top } of pages) {
        document.rect(
            gridLeft + partLeft * cell,
            gridTop + top * cell,
            (right - partLeft) * cell,
            (bottom - top) * cell,
        );
    }

    document.setFont('helvetica', 'bold');
    document.setFontSize((radius * 3) / digitCount / POINT_SIZE);
    document.setTextColor(TEXT_COLOR);
    for (const [position, part] of pages.entries()) {
        const x = gridLeft + ((part.left + part.right) / 2) * cell;
        const y = gridTop + ((part.top + part.bottom) / 2) * cell;

        // The color of a text replaces the one of the shapes in a PDF, so it is set again for each disk.
        document.setFillColor('#FFFFFF');
        document.circle(x, y, radius, 'FD');
        document.text(String(position + 1), x, y, { align: 'center', baseline: 'middle' });
    }
}

/**
 * Draws the preview of a pattern on the cover.
 * @details When the grid has several pages, a second preview on the right shows the number of each page.
 * @param document The PDF.
 * @param pattern The pattern.
 * @param colorMode How the PDF is printed.
 * @returns The position of the bottom of the preview, in millimeters.
 */
export function drawPreview(document: jsPDF, pattern: Pattern, colorMode: ColorMode): number {
    const preview = createPreview(pattern, colorMode);
    const { height, width } = preview.canvas;
    const layout = getGridLayout(pattern);

    if (layout.pages.length === 1) {
        const scale = Math.min(PREVIEW_WIDTH / width, PREVIEW_HEIGHT / height);
        drawImage(document, preview, { left: (PAGE_WIDTH - width * scale) / 2, scale });
        return PREVIEW_TOP + height * scale;
    }

    // Each preview is in the center of its half of the page.
    const halfWidth = (PREVIEW_WIDTH - PREVIEW_GAP) / 2;
    const scale = Math.min(halfWidth / width, PREVIEW_HEIGHT / height);
    const left = MARGIN + (halfWidth - width * scale) / 2;
    const partsPlace = { left: left + halfWidth + PREVIEW_GAP, scale };
    const bottom = PREVIEW_TOP + height * scale;
    drawImage(document, preview, { left, scale });
    drawImage(document, preview, partsPlace);
    drawParts(document, preview, partsPlace, layout, colorMode);
    writeText(document, m.pdf_parts(), MARGIN + halfWidth + PREVIEW_GAP, bottom + 5);
    return bottom;
}
