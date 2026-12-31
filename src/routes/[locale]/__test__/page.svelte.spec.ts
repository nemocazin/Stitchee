import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from '../+page.svelte';
import '../../../styles/app.css';

/**
 * Creates a PNG file with vertical stripes, 100 pixels high.
 * @param name The name of the file.
 * @param width The width of the image.
 * @param colors The color of each stripe.
 * @returns The file.
 */
async function createImageFile(name: string, width = 200, colors = ['#ff0000']): Promise<File> {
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
function readCenterColor(): number[] {
    const canvas = document.querySelector('main canvas');
    if (!(canvas instanceof HTMLCanvasElement)) {
        return [];
    }
    const pixel = canvas.getContext('2d')?.getImageData(canvas.width / 2, canvas.height / 2, 1, 1);
    return Array.from(pixel?.data ?? []).slice(0, 3);
}

/**
 * Checks the size displayed under the slider of the resolution.
 * @param columns The expected number of columns.
 * @param rows The expected number of rows.
 */
async function expectSize(columns: number, rows: number): Promise<void> {
    await expect.element(page.getByLabelText('Width, in stitches')).toHaveValue(columns);
    await expect.element(page.getByLabelText('Height, in stitches')).toHaveValue(rows);
}

describe('/+page.svelte', () => {
    it('should start with a blank pattern and the default settings', async () => {
        render(Page);

        await expect.element(page.getByRole('heading', { level: 1, name: 'Stitchee' })).toBeInTheDocument();
        await expect.element(page.getByRole('button', { name: 'Export pattern' })).toBeInTheDocument();
        await expect.element(page.getByLabelText('Cross stitch pattern')).toBeInTheDocument();
        await expectSize(50, 50);
        await expect.element(page.getByRole('slider').first()).toHaveAttribute('aria-valuenow', '50');
        await expect.element(page.getByRole('slider').last()).toHaveAttribute('aria-valuenow', '20');
        await expect.element(page.getByText('The colors of the pattern will be listed here.')).toBeInTheDocument();
        await expect.element(page.getByRole('heading', { name: 'Colors', exact: true })).toBeInTheDocument();
    });

    it('should hide the sidebar, then show it again', async () => {
        render(Page);
        const title = page.getByRole('heading', { level: 1, name: 'Stitchee' });
        const showButton = page.getByRole('button', { name: 'Show the sidebar' });
        await expect.element(showButton).not.toBeInTheDocument();

        await page.getByRole('radio', { name: 'Circle' }).click();
        await page.getByRole('button', { name: 'Hide the sidebar' }).click();
        await expect.element(title).not.toBeInTheDocument();

        // The settings are still the same.
        await showButton.click();
        await expect.element(title).toBeVisible();
        await expect.element(page.getByRole('radio', { name: 'Circle' })).toBeChecked();
        await expect.element(showButton).not.toBeInTheDocument();
    });

    it('should keep one shape selected', async () => {
        render(Page);

        const circle = page.getByRole('radio', { name: 'Circle' });
        const square = page.getByRole('radio', { name: 'Square' });
        await expect.element(square).toBeChecked();

        await circle.click();
        await expect.element(circle).toBeChecked();
        await expect.element(square).not.toBeChecked();

        // Clicking the active button again must not disable it.
        await circle.click();
        await expect.element(circle).toBeChecked();
    });

    it('should turn an imported image into a pattern', async () => {
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));

        await expect.element(page.getByLabelText('Cross stitch pattern')).toBeInTheDocument();
        await expect.element(page.getByText('cat.png')).toBeInTheDocument();
        await expectSize(120, 60);
        await expect.element(page.getByText('#FF0000')).toBeInTheDocument();

        // Move the slider of the resolution to its maximum.
        await page.getByRole('slider').first().click();
        await userEvent.keyboard('{End}');
        await expectSize(200, 100);
    });

    it('should keep the display mode when another image is imported', async () => {
        render(Page);
        const pixels = page.getByRole('radio', { name: 'Pixels' });
        await expect.element(page.getByRole('radio', { name: 'Stitches', exact: true })).toBeChecked();

        await pixels.click();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expectSize(120, 60);
        await expect.element(pixels).toBeChecked();
    });

    it('should limit the number of colors', async () => {
        render(Page);
        const file = await createImageFile('flag.png', 60, ['red', 'orange', 'blue', 'green', 'black', 'white']);
        await page.getByLabelText('Drop an image here').upload(file);
        await expectSize(60, 100);
        expect(page.getByRole('listitem').elements()).toHaveLength(6);

        // Move the slider of the colors to its minimum.
        await page.getByRole('slider').last().click();
        await userEvent.keyboard('{Home}');
        await expect.poll(() => page.getByRole('listitem').elements().length).toBe(2);
    });

    it('should change a color of the pattern, and keep it when a setting changes', async () => {
        // The pattern is only visible in a window that is wide enough.
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByRole('radio', { name: 'Pixels' }).click();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expect.poll(readCenterColor).toEqual([255, 0, 0]);

        // Type a hex color, then a channel.
        await page.getByRole('button', { name: 'Change #FF0000' }).click();
        await page.getByLabelText('Hex').fill('#102030');
        await expect.element(page.getByText('#102030')).toBeInTheDocument();
        await page.getByLabelText('G', { exact: true }).fill('255');
        await expect.element(page.getByText('#10FF30')).toBeInTheDocument();
        await expect.poll(readCenterColor).toEqual([16, 255, 48]);

        // A new setting keeps the color, and a new image does not.
        await userEvent.keyboard('{Escape}');
        await page.getByRole('radio', { name: 'Circle' }).click();
        await expectSize(60, 60);
        await expect.element(page.getByText('#10FF30')).toBeInTheDocument();
        await page.getByLabelText('cat.png').upload(await createImageFile('dog.png'));
        await expect.element(page.getByText('#FF0000')).toBeInTheDocument();
    });

    it('should copy a color from another one', async () => {
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('flag.png', 200, ['red', 'blue']));

        // Cancel the first time.
        await page.getByRole('button', { name: 'Change #FF0000' }).click();
        await page.getByRole('button', { name: 'Copy another color' }).click();
        await expect.element(page.getByText('Click the color to copy')).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await expect.element(page.getByText('Click the color to copy')).not.toBeInTheDocument();

        await page.getByRole('button', { name: 'Change #FF0000' }).click();
        await page.getByRole('button', { name: 'Copy another color' }).click();
        await page.getByRole('button', { name: 'Copy #0000FF' }).click();

        // Both colors are now a single one.
        await expect.element(page.getByText('7,200 stitches')).toBeInTheDocument();
        expect(page.getByRole('listitem').elements()).toHaveLength(1);
        await page.getByRole('button', { name: 'Undo' }).click();
        await expect.poll(() => page.getByRole('listitem').elements().length).toBe(2);
    });

    it('should wait until the picker is closed to group the same colors', async () => {
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('flag.png', 200, ['red', 'blue']));
        const hexField = page.getByLabelText('Hex');
        await page.getByRole('button', { name: 'Change #FF0000' }).click();
        await hexField.fill('#0000FF');
        await expect.element(page.getByText('#FF0000')).not.toBeInTheDocument();
        expect(page.getByRole('listitem').elements()).toHaveLength(2);

        // Only the color of the picker is changed, even after it was the same as another one.
        await hexField.fill('#00FF00');
        await expect.element(page.getByText('#00FF00')).toBeInTheDocument();
        await expect.element(page.getByText('#0000FF')).toBeInTheDocument();

        await hexField.fill('#0000FF');
        await userEvent.keyboard('{Escape}');
        await expect.element(page.getByText('7,200 stitches')).toBeInTheDocument();

        // The grouped colors are changed together, and are still the same with other settings.
        await page.getByRole('button', { name: 'Change #0000FF' }).click();
        await hexField.fill('#00FF00');
        await userEvent.keyboard('{Escape}');
        await expect.element(page.getByText('#00FF00')).toBeInTheDocument();
        await page.getByRole('radio', { name: 'Circle' }).click();
        await expectSize(60, 60);
        await expect.element(page.getByText('#00FF00')).toBeInTheDocument();
        expect(page.getByRole('listitem').elements()).toHaveLength(1);
    });

    it('should edit a stitch, then warn before discarding it', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: 'Select stitches' }).click();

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
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('flag.png', 200, ['red', 'blue']));
        await page.getByRole('radio', { name: 'Select stitches' }).click();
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

    it('should draw with the pencil', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        const file = await createImageFile('flag.png', 200, ['red', 'white', 'white', 'white', 'white']);
        await page.getByLabelText('Drop an image here').upload(file);
        await expect.element(page.getByRole('button', { name: 'Cross', exact: true })).not.toBeInTheDocument();

        // The cross is selected by default, with a color that is not white.
        await page.getByRole('radio', { name: 'Draw' }).click();
        const cross = page.getByRole('button', { name: 'Cross', exact: true });
        await expect.element(cross).toHaveAttribute('aria-pressed', 'true');
        await page.getByRole('button', { name: 'Diagonal up' }).click();
        await expect.element(cross).toHaveAttribute('aria-pressed', 'false');
        await page.getByLabelText('Cross stitch pattern').click();
        await expect.element(page.getByText('1,441 stitches')).toBeInTheDocument();

        // The stitch that was drawn is the selected one.
        await page.getByRole('radio', { name: 'Select stitches' }).click();
        await page.getByLabelText('Cross stitch pattern').click();
        const diagonal = page.getByRole('button', { name: 'Diagonal up' });
        await expect.element(diagonal).toHaveAttribute('aria-pressed', 'true');
    });

    it('should draw on the blank pattern with any color', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByRole('radio', { name: 'Draw' }).click();

        // Without any color in the pattern, the picker is shown at once.
        await page.getByRole('button', { name: 'Drawing color: #000000' }).click();
        await page.getByLabelText('Hex').fill('#FF0000');
        await userEvent.keyboard('{Escape}');
        await page.getByLabelText('Cross stitch pattern').click();
        await expect.element(page.getByText('1 stitch', { exact: true })).toBeInTheDocument();

        // The size can be changed, once the user agrees to lose the drawing.
        page.getByRole('slider').first().element().focus();
        await userEvent.keyboard('{End}');
        await page.getByRole('button', { name: 'Discard' }).click();
        await expectSize(200, 200);
        await expect.element(page.getByText('1 stitch', { exact: true })).not.toBeInTheDocument();
    });

    it('should show the distance between two cells', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByRole('radio', { name: 'Measure a distance' }).click();
        const canvas = page.getByLabelText('Cross stitch pattern');
        const { height, width } = canvas.element().getBoundingClientRect();
        const cell = (height - 80) / 50;
        const getPosition = (column: number, row: number) => ({
            x: width / 2 + (column + 0.5) * cell,
            y: height / 2 + (row + 0.5) * cell,
        });

        await canvas.click({ position: getPosition(-4, 0) });
        await canvas.click({ position: getPosition(3, 5) });
        await expect.element(page.getByLabelText('Horizontal distance: 7')).toBeInTheDocument();
        await expect.element(page.getByLabelText('Vertical distance: 5')).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await expect.element(page.getByLabelText('Horizontal distance')).not.toBeInTheDocument();
    });

    it('should pick a color, then erase', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        const file = await createImageFile('flag.png', 200, ['red', 'red', 'blue', 'red', 'red']);
        await page.getByLabelText('Drop an image here').upload(file);
        const canvas = page.getByLabelText('Cross stitch pattern');
        const blue = page.getByRole('listitem').filter({ hasText: '#0000FF' });
        await expect.element(blue).toHaveAttribute('aria-current', 'false');

        // The center of the pattern is blue.
        await page.getByRole('radio', { name: 'Pick a color' }).click();
        await canvas.click();
        await expect.element(blue).toHaveAttribute('aria-current', 'true');
        await page.getByRole('radio', { name: 'Draw' }).click();
        await expect.element(page.getByRole('button', { name: 'Drawing color: #0000FF' })).toBeInTheDocument();

        await page.getByRole('radio', { name: 'Erase' }).click();
        await canvas.click();
        await expect.element(page.getByText('1,439 stitches')).toBeInTheDocument();
    });

    it('should fill the pattern with the bucket', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        const file = await createImageFile('flag.png', 200, ['red', 'blue']);
        await page.getByLabelText('Drop an image here').upload(file);
        await page.getByRole('radio', { name: 'Fill a color' }).click();
        await page.getByRole('button', { name: 'Drawing color' }).click();
        await page.getByRole('button', { name: 'Use #0000FF' }).click();
        await userEvent.keyboard('{Escape}');
        await page.getByRole('button', { name: 'Diagonal up' }).click();

        // The right side is blue: the red stitches stay the same.
        const canvas = page.getByLabelText('Cross stitch pattern');
        const { height, width } = canvas.element().getBoundingClientRect();
        // Vitest modifies the positions, so they cannot be used twice.
        const getBluePosition = () => ({ x: (width * 3) / 4, y: height / 2 });
        const undo = page.getByRole('button', { name: 'Undo' });
        await canvas.click({ position: getBluePosition() });
        await expect.element(undo).toBeEnabled();
        expect(page.getByText('3,600 stitches').elements()).toHaveLength(2);

        // Shift fills everything.
        await canvas.click({ modifiers: ['Shift'], position: getBluePosition() });
        await expect.element(page.getByText('7,200 stitches')).toBeInTheDocument();
        await expect.element(page.getByText('#FF0000')).not.toBeInTheDocument();
        await undo.click();
        await expect.element(page.getByText('#FF0000')).toBeInTheDocument();

        // The left side is red.
        await canvas.click({ position: { x: width / 4, y: height / 2 } });
        await expect.element(page.getByText('7,200 stitches')).toBeInTheDocument();
    });

    it('should not use the tool with the right button', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: 'Erase' }).click();
        const canvas = page.getByLabelText('Cross stitch pattern');
        await canvas.click({ button: 'right' });
        await expect.element(page.getByText('7,200 stitches')).toBeInTheDocument();
        await canvas.click();
        await expect.element(page.getByText('7,199 stitches')).toBeInTheDocument();
    });

    it('should move the stitches that do not fit in the toolbar to a menu', async () => {
        await page.viewport(1500, 900);
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: 'Draw' }).click();
        await expect.element(page.getByRole('button', { name: 'Cross', exact: true })).toBeInTheDocument();
        const corner = page.getByRole('button', { name: 'Bottom left corner' });
        await expect.element(corner).not.toBeInTheDocument();

        // Once selected, a stitch of the menu is shown in the toolbar.
        await page.getByRole('button', { name: 'More stitches' }).click();
        await corner.click();
        await expect.element(corner).toHaveAttribute('aria-pressed', 'true');
    });

    it('should use the keyboard shortcuts', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: 'Select stitches' }).click();
        await page.getByLabelText('Cross stitch pattern').click();
        await expect.element(page.getByRole('button', { name: 'Top edge' })).toBeInTheDocument();

        await userEvent.keyboard('{Delete}');
        await expect.element(page.getByText('7,199 stitches')).toBeInTheDocument();
        await userEvent.keyboard('{Control>}z{/Control}');
        await expect.element(page.getByText('7,200 stitches')).toBeInTheDocument();
        await userEvent.keyboard('{Control>}y{/Control}');
        await expect.element(page.getByText('7,199 stitches')).toBeInTheDocument();
    });

    it('should copy, cut and paste with the keyboard', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByRole('radio', { name: 'Draw' }).click();
        const canvas = page.getByLabelText('Cross stitch pattern');
        await canvas.click();
        await page.getByRole('radio', { name: 'Select stitches' }).click();
        await canvas.click();

        await userEvent.keyboard('{Control>}c{/Control}');
        await canvas.hover({ position: { x: 500, y: 300 } });
        await userEvent.keyboard('{Control>}v{/Control}');
        await expect.element(page.getByText('2 stitches', { exact: true })).toBeInTheDocument();

        // The pasted stitch is the selected one.
        await userEvent.keyboard('{Control>}x{/Control}');
        await expect.element(page.getByText('1 stitch', { exact: true })).toBeInTheDocument();
        await canvas.hover({ position: { x: 700, y: 500 } });
        await userEvent.keyboard('{Control>}v{/Control}');
        await expect.element(page.getByText('2 stitches', { exact: true })).toBeInTheDocument();
    });

    it('should import a dropped image', async () => {
        render(Page);
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(await createImageFile('dropped.png'));
        page.getByText('Drop an image here')
            .element()
            .dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));

        await expect.element(page.getByText('dropped.png')).toBeInTheDocument();
        await expectSize(120, 60);
    });

    it('should show an error and keep the pattern when the file is not supported', async () => {
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expectSize(120, 60);

        await page.getByLabelText('cat.png').upload(await createImageFile('cat.gif'));
        const alert = page.getByRole('alertdialog', { name: 'Unsupported file format' });
        await expect.element(alert).toHaveTextContent('"cat.gif" cannot be imported');

        await page.getByRole('button', { name: 'OK' }).click();
        await expect.element(alert).not.toBeInTheDocument();
        await expectSize(120, 60);
    });

    it('should not use the keyboard shortcuts behind an alert', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByRole('radio', { name: 'Draw' }).click();
        await page.getByLabelText('Cross stitch pattern').click();
        const stitchCount = page.getByText('1 stitch', { exact: true });
        await expect.element(stitchCount).toBeInTheDocument();

        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.gif'));
        const alert = page.getByRole('alertdialog', { name: 'Unsupported file format' });
        await expect.element(alert).toBeInTheDocument();
        await userEvent.keyboard('{Control>}z{/Control}');
        await page.getByRole('button', { name: 'OK' }).click();
        await expect.element(alert).not.toBeInTheDocument();
        await expect.element(stitchCount).toBeInTheDocument();

        await userEvent.keyboard('{Control>}z{/Control}');
        await expect.element(stitchCount).not.toBeInTheDocument();
    });

    it('should use the typed size', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        const width = page.getByLabelText('Width, in stitches');
        await userEvent.fill(width, '80');
        await userEvent.keyboard('{Enter}');
        await expectSize(80, 50);

        // An empty field keeps the size, and a number that is too large is reduced.
        await userEvent.clear(width);
        await userEvent.keyboard('{Tab}');
        await expectSize(80, 50);
        await userEvent.fill(width, '5000');
        await userEvent.keyboard('{Enter}');
        await expectSize(1000, 50);

        // Escape forgets the typed number.
        await userEvent.fill(width, '70');
        await userEvent.keyboard('{Escape}');
        await expectSize(1000, 50);
        await userEvent.keyboard('{Tab}');
        await expectSize(1000, 50);

        // An image keeps its proportions.
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expectSize(120, 60);
        await userEvent.fill(width, '75');
        await userEvent.keyboard('{Enter}');
        await expectSize(75, 38);
        await expect.element(page.getByText('37.5%')).toBeInTheDocument();
    });

    it('should wait for the confirmation to use the typed size', async () => {
        await page.viewport(1920, 1080);
        render(Page);
        await page.getByRole('radio', { name: 'Draw' }).click();
        await page.getByLabelText('Cross stitch pattern').click();
        const height = page.getByLabelText('Height, in stitches');

        await userEvent.fill(height, '30');
        await userEvent.keyboard('{Enter}');
        await page.getByRole('button', { name: 'Keep my changes' }).click();
        await expectSize(50, 50);

        await userEvent.fill(height, '30');
        await userEvent.keyboard('{Enter}');
        await page.getByRole('button', { name: 'Discard' }).click();
        await expectSize(50, 30);
    });
});
