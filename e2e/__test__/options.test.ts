import { expect, test } from '@playwright/test';

test('the language can be changed without losing the pattern, and is remembered', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: 'Draw' }).click();
    await page.getByLabel('Cross stitch pattern').click();
    await expect(page.getByText('1 stitch', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Options' }).click();
    await page.getByRole('combobox', { name: 'Language' }).click();
    await page.getByRole('option', { name: 'Français' }).click();

    // The shortcuts of the editor do not change the pattern behind the dialog.
    await page.keyboard.press('Control+z');
    await page.getByRole('button', { name: 'Fermer les options' }).click();

    await expect(page.getByRole('button', { name: 'Exporter le motif' })).toBeVisible();
    await expect(page.getByText('1 point', { exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

    // The app always starts on the root page.
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Exporter le motif' })).toBeVisible();
});

test('the options contain a link to the project', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Options' }).click();

    const link = page.getByRole('link', { name: 'Project on GitHub' });
    await expect(link).toHaveAttribute('href', 'https://github.com/nemocazin/Stitchee');
    await expect(link).toHaveAttribute('target', '_blank');
});
