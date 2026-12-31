import { describe, expect, it } from 'vitest';
import type { ColorMode } from '../../colorMode';
import { createPreview } from '../createPreview';
import { getStitchCode } from '$lib/pattern/pattern';

/**
 * Checks if the preview of a red pattern contains a color other than a gray.
 * @param colorMode How the PDF is printed.
 * @returns True if at least one pixel is colored.
 */
function hasColor(colorMode: ColorMode): boolean {
    const pattern = {
        colorIndexes: new Uint16Array(4),
        columns: 2,
        palette: [{ count: 4, hex: '#FF0000' }],
        rows: 2,
        shape: 'square' as const,
        stitchCodes: new Uint8Array(4).fill(getStitchCode('cross')),
    };
    const { canvas } = createPreview(pattern, colorMode);
    const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data ?? [];
    for (let index = 0; index < pixels.length; index += 4) {
        const [red = 0, green = 0, blue = 0] = pixels.slice(index, index + 3);
        if (Math.max(red, green, blue) - Math.min(red, green, blue) > 2) {
            return true;
        }
    }
    return false;
}

describe('createPreview', () => {
    it('should only contain grays in black and white', () => {
        expect(hasColor('color')).toBe(true);
        expect(hasColor('blackAndWhite')).toBe(false);
    });
});
