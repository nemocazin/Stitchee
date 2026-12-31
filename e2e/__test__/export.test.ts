import { expect, test } from '@playwright/test';

test('the pattern is saved in a PDF', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: 'Draw' }).click();
    await page.getByLabel('Cross stitch pattern').click();
    await page.getByRole('button', { name: 'Export pattern' }).click();

    await page.getByRole('radio', { name: 'Black and white' }).click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save the PDF' }).click();
    expect((await download).suggestedFilename()).toBe('My pattern.pdf');
    await expect(page.getByRole('dialog')).toBeHidden();
});

test('the error of an export is hidden when the dialog is opened again', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: 'Draw' }).click();
    await page.getByLabel('Cross stitch pattern').click();
    await page.getByRole('button', { name: 'Export pattern' }).click();

    // The library that creates the PDF cannot be loaded.
    await page.route('**/*.js', async route => {
        await route.abort();
    });
    await page.getByRole('button', { name: 'Save the PDF' }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    await page.getByRole('button', { name: 'Close the export' }).click();
    await page.getByRole('button', { name: 'Export pattern' }).click();
    await expect(page.getByRole('button', { name: 'Save the PDF' })).toBeVisible();
    await expect(page.getByRole('alert')).toBeHidden();
});
