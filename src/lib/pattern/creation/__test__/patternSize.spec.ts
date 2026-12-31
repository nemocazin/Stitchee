import { describe, expect, it } from 'vitest';
import { getDefaultResolution } from '../patternSize';

/**
 * Creates a transparent image.
 * @param width The width of the image.
 * @param height The height of the image.
 * @returns The image.
 */
async function createImage(width: number, height: number): Promise<ImageBitmap> {
    return await createImageBitmap(new ImageData(width, height));
}

describe('getDefaultResolution', () => {
    it('should keep small images as they are and reduce large ones', async () => {
        expect(getDefaultResolution(await createImage(32, 32))).toBe(100);
        expect(getDefaultResolution(await createImage(400, 100))).toBe(30);
    });
});
