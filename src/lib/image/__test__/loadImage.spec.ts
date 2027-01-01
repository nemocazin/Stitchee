import { describe, expect, it } from 'vitest';
import { err } from 'neverthrow';
import { loadImage } from '../loadImage';

/**
 * Creates an image file.
 * @param name The name of the file.
 * @param type The MIME type of the image.
 * @param width The width of the image.
 * @param height The height of the image.
 * @returns The file.
 */
async function createFile(name: string, type: string, width = 6, height = 4): Promise<File> {
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext('2d')?.fillRect(0, 0, width, height);
    return new File([await canvas.convertToBlob({ type })], name, { type });
}

describe('loadImage', () => {
    it.each([
        ['cat.png', 'image/png'],
        ['cat.jpg', 'image/jpeg'],
        ['CAT.JPEG', 'image/jpeg'],
    ])('should load %s', async (name, type) => {
        const result = await loadImage(await createFile(name, type));
        expect(result._unsafeUnwrap().bitmap).toMatchObject({ width: 6, height: 4 });
        expect(result._unsafeUnwrap().file.type).toBe(type);
    });

    it('should refuse other extensions', async () => {
        expect(await loadImage(await createFile('cat.webp', 'image/webp'))).toEqual(err('unsupported'));
        expect(await loadImage(new File(['hello'], 'png'))).toEqual(err('unsupported'));
    });

    it('should refuse a file that is not really an image', async () => {
        expect(await loadImage(new File(['hello'], 'cat.png', { type: 'image/png' }))).toEqual(err('unreadable'));
    });

    it('should refuse an image that is too large for a canvas', async () => {
        expect(await loadImage(await createFile('cat.png', 'image/png', 16_385, 1))).toEqual(err('tooLarge'));
    });
});
