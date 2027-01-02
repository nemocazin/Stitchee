import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, expectSize, getCellPosition, renderPage } from './pageTesting';
import { VIEW_MARGIN_TOP } from '$lib/editor/editorView.svelte';

describe('Drawing', () => {
    it('should draw with the pencil', async () => {
        await renderPage();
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
        await page.getByRole('radio', { name: 'Select and move stitches' }).click();
        await page.getByLabelText('Cross stitch pattern').click();
        const diagonal = page.getByRole('button', { name: 'Diagonal up' });
        await expect.element(diagonal).toHaveAttribute('aria-pressed', 'true');
    });

    it('should draw on the blank pattern with any color', async () => {
        await renderPage();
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

    it('should pick a color, then erase', async () => {
        await renderPage();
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
        await renderPage();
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
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: 'Erase' }).click();
        const canvas = page.getByLabelText('Cross stitch pattern');
        await canvas.click({ button: 'right' });
        await expect.element(page.getByText('7,200 stitches')).toBeInTheDocument();
        await canvas.click();
        await expect.element(page.getByText('7,199 stitches')).toBeInTheDocument();
    });

    it('should show all the stitches in a row that does not move the pattern', async () => {
        await renderPage(1280, 720);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        const getHeight = () => page.getByLabelText('Cross stitch pattern').element().getBoundingClientRect().height;
        const height = getHeight();
        await page.getByRole('radio', { name: 'Draw' }).click();
        await expect.element(page.getByRole('button', { name: 'Bottom left corner' })).toBeVisible();
        await expect.element(page.getByRole('button', { name: 'More stitches' })).not.toBeInTheDocument();
        expect(getHeight()).toBe(height);

        // The row does not hide the top of the pattern, nor its frame.
        const frameWidth = 10;
        const row = page.getByRole('group', { name: 'Type of stitch' }).element().getBoundingClientRect();
        const canvas = page.getByLabelText('Cross stitch pattern').element().getBoundingClientRect();
        expect(canvas.top + VIEW_MARGIN_TOP - frameWidth).toBeGreaterThan(row.bottom);
    });

    it('should give the same width to all the display modes', async () => {
        await renderPage();
        const widths = ['Pixels', 'Stitches', '3D'].map(name =>
            Math.round(page.getByRole('radio', { exact: true, name }).element().getBoundingClientRect().width),
        );
        expect(new Set(widths).size).toBe(1);
    });

    it('should move the stitches that do not fit in the toolbar to a menu', async () => {
        // The smallest window.
        await renderPage(1024, 720);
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

    it('should show the distance between two cells', async () => {
        await renderPage();
        await page.getByRole('radio', { name: 'Measure a distance' }).click();
        const canvas = page.getByLabelText('Cross stitch pattern');
        const getPosition = (column: number, row: number) => getCellPosition({ columns: 50, rows: 50 }, column, row);

        await canvas.click({ position: getPosition(-4, 0) });
        await canvas.click({ position: getPosition(3, 5) });
        await expect.element(page.getByLabelText('Horizontal distance: 7')).toBeInTheDocument();
        await expect.element(page.getByLabelText('Vertical distance: 5')).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await expect.element(page.getByLabelText('Horizontal distance')).not.toBeInTheDocument();
    });
});
