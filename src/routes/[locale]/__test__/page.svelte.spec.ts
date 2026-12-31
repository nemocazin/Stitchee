import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, expectSize, renderPage } from './pageTesting';

describe('Page', () => {
    it('should start with a blank pattern and the default settings', async () => {
        await renderPage();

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
        await renderPage();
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

    it('should keep the display mode when another image is imported', async () => {
        await renderPage();
        const pixels = page.getByRole('radio', { name: 'Pixels' });
        await expect.element(page.getByRole('radio', { name: 'Stitches', exact: true })).toBeChecked();

        await pixels.click();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expectSize(120, 60);
        await expect.element(pixels).toBeChecked();
    });
});
