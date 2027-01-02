import { page } from 'vitest/browser';
import { expect } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from '../+page.svelte';
import { VIEW_MARGIN, VIEW_MARGIN_TOP } from '$lib/editor/editorView.svelte';
import type { PatternSize } from '$lib/pattern/creation/patternSize';
import '../../../styles/app.css';

/**
 * Shows the page in a window that is wide enough to use the pattern.
 * @param width The width of the window, in pixels.
 * @param height The height of the window, in pixels.
 */
export async function renderPage(width = 1920, height = 1080): Promise<void> {
    await page.viewport(width, height);
    render(Page);
}

/**
 * Creates a PNG file with vertical stripes, 100 pixels high.
 * @param name The name of the file.
 * @param width The width of the image.
 * @param colors The color of each stripe.
 * @returns The file.
 */
export async function createImageFile(name: string, width = 200, colors = ['#ff0000']): Promise<File> {
    const canvas = new OffscreenCanvas(width, 100);
    const context = canvas.getContext('2d');
    const stripeWidth = width / colors.length;
    colors.forEach((color, index) => {
        if (context) {
            context.fillStyle = color;
            context.fillRect(index * stripeWidth, 0, stripeWidth, 100);
        }
    });
    return new File([await canvas.convertToBlob()], name, { type: 'image/png' });
}

/**
 * Reads the color at the center of the pattern.
 * @returns The red, green and blue values.
 */
export function readCenterColor(): number[] {
    const canvas = document.querySelector('main canvas');
    if (!(canvas instanceof HTMLCanvasElement)) {
        return [];
    }
    const pixel = canvas.getContext('2d')?.getImageData(canvas.width / 2, canvas.height / 2, 1, 1);
    return Array.from(pixel?.data ?? []).slice(0, 3);
}

/**
 * Finds the position of a cell on the canvas, when the whole pattern is shown.
 * @param pattern The size of the pattern, in cells.
 * @param column The number of columns from the center of the pattern.
 * @param row The number of rows from the center of the pattern.
 * @returns The position of the middle of the cell.
 */
export function getCellPosition(pattern: PatternSize, column: number, row: number): { x: number; y: number } {
    const { height, width } = page.getByLabelText('Cross stitch pattern').element().getBoundingClientRect();
    const availableHeight = height - VIEW_MARGIN_TOP - VIEW_MARGIN;
    const cell = Math.min((width - VIEW_MARGIN * 2) / pattern.columns, availableHeight / pattern.rows);
    return {
        x: width / 2 + (column + 0.5) * cell,
        y: VIEW_MARGIN_TOP + availableHeight / 2 + (row + 0.5) * cell,
    };
}

/**
 * Checks the size displayed under the slider of the resolution.
 * @param columns The expected number of columns.
 * @param rows The expected number of rows.
 */
export async function expectSize(columns: number, rows: number): Promise<void> {
    await expect.element(page.getByLabelText('Width, in stitches')).toHaveValue(columns);
    await expect.element(page.getByLabelText('Height, in stitches')).toHaveValue(rows);
}
