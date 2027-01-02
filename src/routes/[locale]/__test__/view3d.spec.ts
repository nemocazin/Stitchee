import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, renderPage } from './pageTesting';

describe('3D view', () => {
    it('should show the pattern in 3D, without the tools', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: '3D' }).click();

        const view = page.getByLabelText('Cross stitch pattern in 3D');
        await expect.element(view).toHaveAttribute('aria-busy', 'false');
        await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
        await expect.element(page.getByRole('radio', { name: 'Draw' })).toBeDisabled();
        await expect.element(page.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
        await page.getByRole('button', { name: 'Fit to view' }).click();

        await page.getByRole('radio', { exact: true, name: 'Stitches' }).click();
        await expect.element(view).not.toBeInTheDocument();
        await expect.element(page.getByRole('radio', { name: 'Draw' })).toBeEnabled();
    });

    it('should keep the selected stitches when the delete key is pressed', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: 'Select' }).click();
        await page.getByLabelText('Cross stitch pattern').click();
        await page.getByRole('radio', { name: '3D' }).click();
        await userEvent.keyboard('{Delete}');
        await expect.element(page.getByText('7,200 stitches')).toBeInTheDocument();

        await page.getByRole('radio', { exact: true, name: 'Stitches' }).click();
        await userEvent.keyboard('{Delete}');
        await expect.element(page.getByText('7,199 stitches')).toBeInTheDocument();
    });
});
