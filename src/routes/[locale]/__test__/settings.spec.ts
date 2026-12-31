import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, expectSize, renderPage } from './pageTesting';

describe('Settings', () => {
    it('should keep one shape selected', async () => {
        await renderPage();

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

    it('should limit the number of colors', async () => {
        await renderPage();
        const file = await createImageFile('flag.png', 60, ['red', 'orange', 'blue', 'green', 'black', 'white']);
        await page.getByLabelText('Drop an image here').upload(file);
        await expectSize(60, 100);
        expect(page.getByRole('listitem').elements()).toHaveLength(6);

        // Move the slider of the colors to its minimum.
        page.getByRole('slider').last().element().focus();
        await userEvent.keyboard('{Home}');
        await expect.poll(() => page.getByRole('listitem').elements().length).toBe(2);
    });

    it('should use the typed size', async () => {
        await renderPage();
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
        await renderPage();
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
