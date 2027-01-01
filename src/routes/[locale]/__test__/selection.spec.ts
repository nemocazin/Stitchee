import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, expectSize, renderPage } from './pageTesting';

describe('Selection', () => {
    it('should edit a stitch, then warn before discarding it', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: 'Select and move stitches' }).click();

        // The click is at the center of the pattern.
        const canvas = page.getByLabelText('Cross stitch pattern');
        await canvas.click();
        await expect
            .element(page.getByRole('button', { name: 'Cross', exact: true }))
            .toHaveAttribute('aria-pressed', 'true');
        await page.getByRole('button', { name: 'Top edge' }).click();
        await expect.element(page.getByRole('button', { name: 'Top edge' })).toHaveAttribute('aria-pressed', 'true');

        // Change its color, then delete it.
        await page.getByRole('button', { name: 'Other color' }).click();
        await page.getByLabelText('Hex').fill('#00FF00');
        await expect.element(page.getByText('#00FF00')).toBeInTheDocument();
        await expect.element(page.getByText('1 stitch', { exact: true })).toBeInTheDocument();
        await page.getByRole('button', { name: 'Delete the selection' }).click();
        await expect.element(page.getByText('#00FF00')).not.toBeInTheDocument();
        await expect.element(page.getByText('7,199 stitches')).toBeInTheDocument();

        // Keep the changes, then discard them.
        await page.getByRole('radio', { name: 'Circle' }).click();
        await page.getByRole('button', { name: 'Keep my changes' }).click();
        await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
        await expect.element(page.getByText('7,199 stitches')).toBeInTheDocument();
        await page.getByRole('radio', { name: 'Circle' }).click();
        await page.getByRole('button', { name: 'Discard' }).click();
        await expectSize(60, 60);
    });

    it('should select several stitches with the mouse, Ctrl and Shift', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('flag.png', 200, ['red', 'blue']));
        await page.getByRole('radio', { name: 'Select and move stitches' }).click();
        const canvas = page.getByLabelText('Cross stitch pattern');
        const { height, width } = canvas.element().getBoundingClientRect();
        const cell = Math.min((width - 80) / 120, (height - 80) / 60);

        /**
         * Finds a position on the canvas.
         * @param column The number of cells from the center of the pattern.
         * @param row The number of cells from the center of the pattern.
         * @returns The position of the middle of the cell.
         */
        function getPosition(column: number, row: number): { x: number; y: number } {
            return { x: width / 2 + (column + 0.5) * cell, y: height / 2 + (row + 0.5) * cell };
        }

        // Drag over 4 × 3 cells, on both colors.
        await userEvent.dragAndDrop(canvas, canvas, {
            sourcePosition: getPosition(-2, 0),
            targetPosition: getPosition(1, 2),
        });
        await expect.element(page.getByText('12 stitches selected')).toBeInTheDocument();
        await expect
            .element(page.getByRole('button', { name: 'Use #FF0000' }))
            .toHaveAttribute('aria-pressed', 'false');

        // Move them by 3 cells, which hides the panel in the meantime. Then, undo the move.
        await userEvent.dragAndDrop(canvas, canvas, {
            sourcePosition: getPosition(-2, 0),
            targetPosition: getPosition(1, 0),
        });
        await expect.element(page.getByText('12 stitches selected')).toBeInTheDocument();
        await expect.element(page.getByText('3,591 stitches')).toBeInTheDocument();
        await userEvent.keyboard('{Control>}z{/Control}');
        await expect.element(page.getByText('3,591 stitches')).not.toBeInTheDocument();
        await expect.element(page.getByText('12 stitches selected')).toBeInTheDocument();

        // Remove a cell, then add another one.
        await canvas.click({ modifiers: ['Control'], position: getPosition(0, 0) });
        await expect.element(page.getByText('11 stitches selected')).toBeInTheDocument();
        await canvas.click({ modifiers: ['Control'], position: getPosition(5, 5) });
        await expect.element(page.getByText('12 stitches selected')).toBeInTheDocument();

        // Extend from the last clicked cell.
        await canvas.click({ modifiers: ['Shift'], position: getPosition(9, 6) });
        await expect.element(page.getByText('10 stitches selected')).toBeInTheDocument();
        await page.getByRole('button', { name: 'Delete the selection' }).click();
        await expect.element(page.getByText('3,590 stitches')).toBeInTheDocument();

        // A click outside of the pattern unselects everything.
        await canvas.click({ position: getPosition(-5, -5) });
        await expect.element(page.getByRole('region', { name: 'Selection' })).toBeInTheDocument();
        await canvas.click({ position: { x: 5, y: height - 5 } });
        await expect.element(page.getByRole('region', { name: 'Selection' })).not.toBeInTheDocument();
    });
});
