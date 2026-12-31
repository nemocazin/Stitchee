import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { createImageFile, expectSize, renderPage } from './pageTesting';

describe('Import', () => {
    it('should turn an imported image into a pattern', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));

        await expect.element(page.getByLabelText('Cross stitch pattern')).toBeInTheDocument();
        await expect.element(page.getByText('cat.png')).toBeInTheDocument();
        await expectSize(120, 60);
        await expect.element(page.getByText('#FF0000')).toBeInTheDocument();

        // Move the slider of the resolution to its maximum.
        page.getByRole('slider').first().element().focus();
        await userEvent.keyboard('{End}');
        await expectSize(200, 100);
    });

    it('should import a dropped image', async () => {
        await renderPage();
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(await createImageFile('dropped.png'));
        page.getByText('Drop an image here')
            .element()
            .dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));

        await expect.element(page.getByText('dropped.png')).toBeInTheDocument();
        await expectSize(120, 60);
    });

    it('should show an error and keep the pattern when the file is not supported', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expectSize(120, 60);

        await page.getByLabelText('cat.png').upload(await createImageFile('cat.gif'));
        const alert = page.getByRole('alertdialog', { name: 'Unsupported file format' });
        await expect.element(alert).toHaveTextContent('"cat.gif" cannot be imported');

        await page.getByRole('button', { name: 'OK' }).click();
        await expect.element(alert).not.toBeInTheDocument();
        await expectSize(120, 60);
    });
});
