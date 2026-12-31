import { expect, test } from '@playwright/test';

test('the mirrors repeat what is drawn, and can be turned off', async ({ page }) => {
    await page.goto('/');
    const canvas = page.getByLabel('Cross stitch pattern');
    const horizontalMirror = page.getByRole('button', { name: 'Horizontal mirror' });
    const verticalMirror = page.getByRole('button', { name: 'Vertical mirror' });

    // Only the pencil has a mirror.
    await expect(horizontalMirror).toBeHidden();
    await page.getByRole('radio', { name: 'Draw' }).click();

    // Each click is in another cell of the top left quarter, away from the center.
    const { height, width } = (await canvas.boundingBox()) ?? { height: 0, width: 0 };
    await horizontalMirror.click();
    await expect(horizontalMirror).toHaveAttribute('aria-pressed', 'true');
    await canvas.click({ position: { x: width / 2 - 50, y: height / 2 - 50 } });
    await expect(page.getByText('2 stitches', { exact: true })).toBeVisible();

    await verticalMirror.click();
    await canvas.click({ position: { x: width / 2 - 100, y: height / 2 - 50 } });
    await expect(page.getByText('6 stitches', { exact: true })).toBeVisible();

    await horizontalMirror.click();
    await verticalMirror.click();
    await canvas.click({ position: { x: width / 2 - 150, y: height / 2 - 50 } });
    await expect(page.getByText('7 stitches', { exact: true })).toBeVisible();
});
