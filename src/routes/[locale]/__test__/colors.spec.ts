import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, expectSize, readCenterColor, renderPage } from './pageTesting';

describe('Colors', () => {
    it('should change a color of the pattern, and keep it when a setting changes', async () => {
        await renderPage();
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
        await page.getByRole('button', { name: "Don't save" }).click();
        await expect.element(page.getByText('#FF0000')).toBeInTheDocument();
    });

    it('should show the closest DMC thread of each color', async () => {
        await renderPage();
        await page
            .getByLabelText('Drop an image here')
            .upload(await createImageFile('flag.png', 200, ['black', 'white']));
        await expect.element(page.getByRole('listitem').filter({ hasText: '#000000' })).toHaveTextContent('DMC 310');
        await expect.element(page.getByRole('listitem').filter({ hasText: '#FFFFFF' })).toHaveTextContent('DMC B5200');
    });

    it('should copy a color from another one', async () => {
        await renderPage();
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
        await renderPage();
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
        await expect.element(page.getByText('#00FF00', { exact: true })).toBeInTheDocument();
        await page.getByRole('radio', { name: 'Circle' }).click();
        await expectSize(60, 60);
        await expect.element(page.getByText('#00FF00')).toBeInTheDocument();
        expect(page.getByRole('listitem').elements()).toHaveLength(1);
    });
});
