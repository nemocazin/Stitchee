import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, renderPage } from './pageTesting';

describe('Shortcuts', () => {
    it('should use the keyboard shortcuts', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('radio', { name: 'Select and move stitches' }).click();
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
        await renderPage();
        await page.getByRole('radio', { name: 'Draw' }).click();
        const canvas = page.getByLabelText('Cross stitch pattern');
        await canvas.click();
        await page.getByRole('radio', { name: 'Select and move stitches' }).click();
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

    it('should select the tools with their keys, except in a field or a menu', async () => {
        await renderPage();
        const draw = page.getByRole('radio', { name: 'Draw' });
        const erase = page.getByRole('radio', { name: 'Erase' });
        await userEvent.keyboard('b');
        await expect.element(draw).toBeChecked();

        await page.getByLabelText('Width, in stitches').click();
        await userEvent.keyboard('e');
        await expect.element(draw).toBeChecked();

        await page.getByRole('button', { name: 'New project' }).click();
        await expect.element(page.getByRole('menu')).toBeInTheDocument();
        await userEvent.keyboard('e');
        await expect.element(draw).toBeChecked();
        await userEvent.keyboard('{Escape}');
        await expect.element(page.getByRole('menu')).not.toBeInTheDocument();

        await userEvent.keyboard('e');
        await expect.element(erase).toBeChecked();
    });

    it('should show the shortcut of a button when it is hovered', async () => {
        await renderPage();
        await page.getByRole('radio', { name: 'Draw' }).hover();
        await expect.element(page.getByText('B', { exact: true })).toBeVisible();
        await page.getByLabelText('Cross stitch pattern').hover();
        await expect.element(page.getByText('B', { exact: true })).not.toBeInTheDocument();
    });

    it('should not use the keyboard shortcuts behind an alert', async () => {
        await renderPage();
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
});
