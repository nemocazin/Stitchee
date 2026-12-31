import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, renderPage } from './pageTesting';

describe('Export', () => {
    it('should only export a pattern that has stitches', async () => {
        await renderPage();
        const button = page.getByRole('button', { name: 'Export pattern' });
        await expect.element(button).toBeDisabled();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expect.element(button).toBeEnabled();
    });

    it('should show the finished size and the number of pages', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('button', { name: 'Export pattern' }).click();

        // The pattern has 120 × 60 cells.
        await expect.element(page.getByText('21.8 × 10.9 cm')).toBeInTheDocument();
        await expect.element(page.getByText('3', { exact: true })).toBeInTheDocument();
        await page.getByRole('combobox', { name: 'Fabric' }).click();
        await page.getByRole('option', { name: 'Aida 18' }).click();
        await expect.element(page.getByText('16.9 × 8.5 cm')).toBeInTheDocument();
    });
});
