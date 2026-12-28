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

describe('/+page.svelte', () => {
    it('should render the sidebar, the empty editor and the colors', async () => {
        render(Page);

        await expect.element(page.getByRole('heading', { level: 1, name: 'Stitchee' })).toBeInTheDocument();
        await expect.element(page.getByRole('button', { name: 'Export pattern' })).toBeInTheDocument();
        await expect.element(page.getByText('No pattern yet')).toBeInTheDocument();
        await expect.element(page.getByRole('heading', { name: 'Colors', exact: true })).toBeInTheDocument();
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
        await expect.element(page.getByText('120 × 60 stitches')).toBeInTheDocument();
        await expect.element(page.getByText('#FF0000')).toBeInTheDocument();

        // Move the slider of the resolution to its maximum.
        await page.getByRole('slider').first().click();
        await userEvent.keyboard('{End}');
        await expect.element(page.getByText('200 × 100 stitches')).toBeInTheDocument();
    });

    it('should keep the display mode when another image is imported', async () => {
        render(Page);
        const pixels = page.getByRole('radio', { name: 'Pixels' });
        await expect.element(page.getByRole('radio', { name: 'Stitches' })).toBeChecked();

        await pixels.click();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expect.element(page.getByText('120 × 60 stitches')).toBeInTheDocument();
        await expect.element(pixels).toBeChecked();
    });

    it('should limit the number of colors', async () => {
        render(Page);
        const file = await createImageFile('flag.png', 60, ['red', 'orange', 'blue', 'green', 'black', 'white']);
        await page.getByLabelText('Drop an image here').upload(file);
        await expect.element(page.getByText('60 × 100 stitches')).toBeInTheDocument();
        expect(page.getByRole('listitem').elements()).toHaveLength(6);

        // Move the slider of the colors to its minimum.
        await page.getByRole('slider').last().click();
        await userEvent.keyboard('{Home}');
        await expect.poll(() => page.getByRole('listitem').elements().length).toBe(2);
    });

    it('should import a dropped image', async () => {
        render(Page);
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(await createImageFile('dropped.png'));
        page.getByText('Drop an image here')
            .element()
            .dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));

        await expect.element(page.getByText('dropped.png')).toBeInTheDocument();
        await expect.element(page.getByText('120 × 60 stitches')).toBeInTheDocument();
    });

    it('should show an error and keep the pattern when the file is not supported', async () => {
        render(Page);
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expect.element(page.getByText('120 × 60 stitches')).toBeInTheDocument();

        await page.getByLabelText('cat.png').upload(await createImageFile('cat.gif'));
        const alert = page.getByRole('alertdialog', { name: 'Unsupported file format' });
        await expect.element(alert).toHaveTextContent('"cat.gif" cannot be imported');

        await page.getByRole('button', { name: 'OK' }).click();
        await expect.element(alert).not.toBeInTheDocument();
        await expect.element(page.getByText('120 × 60 stitches')).toBeInTheDocument();
    });
});
