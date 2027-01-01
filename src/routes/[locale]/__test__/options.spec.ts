import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { renderPage } from './pageTesting';

describe('Options', () => {
    it('should contain a link to the project, which opens outside of the app', async () => {
        await renderPage();
        await page.getByRole('button', { name: 'Options' }).click();
        const link = page.getByRole('link', { name: 'Project on GitHub' });
        await expect.element(link).toHaveAttribute('href', 'https://github.com/nemocazin/Stitchee');
        await expect.element(link).toHaveAttribute('target', '_blank');
    });
});
