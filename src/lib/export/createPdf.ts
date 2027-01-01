import type { jsPDF } from 'jspdf';
import { ResultAsync } from 'neverthrow';
import { drawCover, type PdfContent } from './drawing/drawCover';
import { drawGrid } from './drawing/drawGrid';
import { drawLegend, NEXT_LEGEND_TOP } from './drawing/drawLegend';
import { drawMap } from './drawing/drawMap';
import { getGridLayout, GRID_LEFT, MARGIN, PAGE_HEIGHT, PAGE_WIDTH, splitLegend } from './pdfLayout';
import { toPdfText } from './pdfText';
import { listThreads } from './chart/threads';
import { fitText, writeText, writeTitle } from './drawing/writeText';
import { m } from '$lib/generated/paraglide/messages.js';
import type { Pattern } from '$lib/pattern/pattern';
import { formatDuration, formatFileSize, log } from '$lib/shared/log';

/** Reason why a PDF cannot be created: the pattern is too large for the memory. */
export type PdfError = 'pdfFailed';

/**
 * Counts the pages of the PDF of a pattern.
 * @param pattern The pattern.
 * @returns The number of pages, including the legend.
 */
export function countPdfPages(pattern: Pattern): number {
    return splitLegend(listThreads(pattern.palette)).length + getGridLayout(pattern).pages.length;
}

/**
 * Writes the name of the pattern and the number of the page at the bottom of each page.
 * @param document The PDF, with all its pages.
 * @param title The name of the pattern.
 */
function writeFooters(document: jsPDF, title: string): void {
    const total = document.getNumberOfPages();
    for (let page = 1; page <= total; page += 1) {
        document.setPage(page);
        writeText(document, fitText(document, title, PAGE_WIDTH / 2), MARGIN, PAGE_HEIGHT - 10);
        const pageNumber = toPdfText(m.pdf_page({ page, total }));
        document.text(pageNumber, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 10, { align: 'right' });
    }
}

/**
 * Draws all the pages of a PDF.
 * @param content What to write.
 * @returns The PDF.
 */
async function drawPdf(content: PdfContent): Promise<jsPDF> {
    // The library is only loaded when it is needed, since it is large.
    const { jsPDF: Document } = await import('jspdf');
    const document = new Document({ compress: true, floatPrecision: 3, format: 'a4', precision: 3, unit: 'mm' });

    const { colorMode, pattern, title } = content;
    const threads = listThreads(pattern.palette);
    const [firstThreads = [], ...nextThreads] = splitLegend(threads);
    drawCover(document, content, threads, firstThreads);
    for (const pageThreads of nextThreads) {
        document.addPage();
        drawLegend(document, pageThreads, NEXT_LEGEND_TOP, colorMode);
    }

    const layout = getGridLayout(pattern);
    for (const [position, bounds] of layout.pages.entries()) {
        // Let the window respond between two pages.
        await new Promise(resolve => {
            setTimeout(resolve);
        });

        document.addPage();
        writeTitle(document, m.pdf_grid({ page: position + 1, total: layout.pages.length }), 13);
        const { bottom, left, right, top } = bounds;
        writeText(document, m.pdf_range({ bottom, left: left + 1, right, top: top + 1 }), GRID_LEFT + 40, 20);
        if (layout.pages.length > 1) {
            drawMap(document, layout, bounds, colorMode);
        }
        drawGrid(document, { bounds, cellSize: layout.cellSize, colorMode, pattern, threads });
    }

    writeFooters(document, title);
    return document;
}

/**
 * Creates a PDF with the preview of a pattern, its colors and its grid.
 * @param content What to write.
 * @returns The file, or an error if it cannot be created.
 */
export function createPdf(content: PdfContent): ResultAsync<Blob, PdfError> {
    const startTime = performance.now();
    return ResultAsync.fromPromise(
        drawPdf(content).then(document => document.output('blob')),
        (error): PdfError => {
            log.error('The PDF cannot be created.', error);
            return 'pdfFailed';
        },
    ).map(file => {
        const pageCount = countPdfPages(content.pattern);
        log.info(`PDF created: ${pageCount} pages, ${formatFileSize(file.size)}, in ${formatDuration(startTime)}.`);
        return file;
    });
}
