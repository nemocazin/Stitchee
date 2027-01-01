import type { jsPDF } from 'jspdf';
import type { ColorMode } from '../colorMode';
import { drawLegend } from './drawLegend';
import { drawPreview } from './drawPreview';
import { getFinishedSize, type FabricCount } from '../chart/fabric';
import { MARGIN } from '../pdfLayout';
import type { Thread } from '../chart/threads';
import { writeText, writeTitle } from './writeText';
import { formatStitchCount } from '$lib/shared/formatStitchCount';
import { m } from '$lib/generated/paraglide/messages.js';
import { formatNumber } from '$lib/shared/i18n.svelte';
import type { Pattern } from '$lib/pattern/pattern';

/** Space between the preview and the legend, in millimeters. */
const LEGEND_GAP = 12;

/**
 * What to write in a PDF.
 * @property colorMode How the PDF is printed.
 * @property fabricCount The number of stitches per inch of the fabric.
 * @property pattern The pattern.
 * @property title The name of the pattern.
 */
export type PdfContent = {
    colorMode: ColorMode;
    fabricCount: FabricCount;
    pattern: Pattern;
    title: string;
};

/**
 * Draws the first page: the description of the pattern, its preview and its first colors.
 * @param document The PDF.
 * @param content What to write.
 * @param threads The colors to stitch.
 * @param firstThreads The colors to list on this page.
 */
export function drawCover(document: jsPDF, content: PdfContent, threads: Thread[], firstThreads: Thread[]): void {
    const { colorMode, fabricCount, pattern, title } = content;
    const { columns, rows } = pattern;
    writeTitle(document, title, 20);

    const { height, width } = getFinishedSize(pattern, fabricCount);
    const stitchCount = threads.reduce((total, { count }) => total + count, 0);
    const size = m.pdf_size({ columns: formatNumber(columns), rows: formatNumber(rows) });
    writeText(document, `${size} – ${formatStitchCount(stitchCount)}`, MARGIN, 29);
    const finishedSize = m.export_size({ height: formatNumber(height), width: formatNumber(width) });
    writeText(document, m.pdf_finished_size({ count: fabricCount, size: finishedSize }), MARGIN, 35);
    writeText(document, m.pdf_center(), MARGIN, 41);

    const previewBottom = drawPreview(document, pattern, colorMode);
    drawLegend(document, firstThreads, previewBottom + LEGEND_GAP, colorMode);
}
