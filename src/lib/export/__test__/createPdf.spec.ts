import { describe, expect, it } from 'vitest';
import { countPdfPages, createPdf } from '../createPdf';
import { getStitchCode, STITCHES, type Pattern, type PatternShape } from '$lib/pattern/pattern';

/**
 * Creates a pattern with all the stitches and many colors.
 * @param size The number of cells on each side.
 * @param shape The shape of the pattern.
 * @param colorCount The number of colors.
 * @returns The pattern.
 */
function createTestPattern(size: number, shape: PatternShape, colorCount: number): Pattern {
    const palette = Array.from({ length: colorCount }, (_, index) => ({
        count: index + 1,
        hex: `#${(index * 4999).toString(16).padStart(6, '0').toUpperCase()}`,
    }));
    return {
        colorIndexes: Uint16Array.from({ length: size * size }, (_, cell) => cell % colorCount),
        columns: size,
        palette,
        rows: size,
        shape,
        stitchCodes: Uint8Array.from({ length: size * size }, (_, cell) =>
            getStitchCode(STITCHES[cell % STITCHES.length] ?? 'cross'),
        ),
    };
}

describe('createPdf', () => {
    it('should create as many pages as announced', async () => {
        const contents = [
            { colorMode: 'color', pattern: createTestPattern(20, 'square', 3) },
            { colorMode: 'blackAndWhite', pattern: createTestPattern(90, 'circle', 100) },
        ] as const;
        for (const { colorMode, pattern } of contents) {
            const result = await createPdf({ colorMode, fabricCount: 14, pattern, title: 'Chat 猫' });
            const file = result.unwrapOr(new Blob());
            const text = await file.text();
            expect(file.type).toBe('application/pdf');
            expect(text.startsWith('%PDF-')).toBe(true);
            expect(text.match(/\/Type \/Page\b(?!s)/g)).toHaveLength(countPdfPages(pattern));
        }
        expect(countPdfPages(createTestPattern(20, 'square', 3))).toBe(2);
        expect(countPdfPages(createTestPattern(90, 'circle', 100))).toBe(6);
    });
});
