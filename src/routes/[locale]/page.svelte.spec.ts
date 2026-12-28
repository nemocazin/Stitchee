import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Page from './+page.svelte';

describe('/+page.svelte', () => {
    it('should render the sidebar, the canvas and the colors', async () => {
        render(Page);

        await expect.element(page.getByRole('heading', { level: 1, name: 'Stitchee' })).toBeInTheDocument();
        await expect.element(page.getByRole('button', { name: 'Export pattern' })).toBeInTheDocument();
        await expect.element(page.getByLabelText('Cross stitch pattern')).toBeInTheDocument();
        await expect.element(page.getByRole('heading', { name: 'Colors' })).toBeInTheDocument();
    });

    it('should keep one shape selected', async () => {
        render(Page);

        const circle = page.getByRole('radio', { name: 'Circle' });
        const square = page.getByRole('radio', { name: 'Square' });
        await expect.element(square).toBeChecked();

        await circle.click();
        await expect.element(circle).toBeChecked();
        await expect.element(square).not.toBeChecked();

        await circle.click();
        await expect.element(circle).toBeChecked();
    });
});
