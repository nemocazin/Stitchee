import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, getSettingsSize, getSizeLimits, resizeSide, type PatternSettings } from '../patternSettings';

/**
 * Creates the settings of a pattern made from an image.
 * @param width The width of the image.
 * @param height The height of the image.
 * @returns The settings.
 */
async function createImageSettings(width: number, height: number): Promise<PatternSettings> {
    return { ...DEFAULT_SETTINGS, image: await createImageBitmap(new ImageData(width, height)) };
}

describe('patternSettings', () => {
    it('should change each side of a blank pattern', () => {
        const settings = { ...DEFAULT_SETTINGS, ...resizeSide(DEFAULT_SETTINGS, 'columns', 80) };
        expect(getSettingsSize(settings)).toEqual({ columns: 80, rows: 50 });
        expect(getSettingsSize({ ...settings, ...resizeSide(settings, 'rows', 30) })).toEqual({
            columns: 80,
            rows: 30,
        });
    });

    it('should keep a circle as wide as it is high', () => {
        const settings: PatternSettings = { ...DEFAULT_SETTINGS, blankColumns: 80, shape: 'circle' };
        expect(getSettingsSize(settings)).toEqual({ columns: 50, rows: 50 });
        expect(getSettingsSize({ ...settings, ...resizeSide(settings, 'rows', 60) })).toEqual({
            columns: 60,
            rows: 60,
        });
        expect(getSettingsSize({ ...settings, blankRows: 1 })).toEqual({ columns: 3, rows: 3 });
    });

    it('should give the exact size to a side of an image, and keep its proportions', async () => {
        const settings = await createImageSettings(301, 200);
        for (let count = 1; count <= 200; count += 1) {
            expect(getSettingsSize({ ...settings, ...resizeSide(settings, 'rows', count) }).rows).toBe(count);
        }
        const change = resizeSide(settings, 'columns', 75);
        expect(getSettingsSize({ ...settings, ...change })).toEqual({ columns: 75, rows: 50 });
    });

    it('should limit the size', async () => {
        const settings = await createImageSettings(300, 200);
        expect(getSizeLimits(DEFAULT_SETTINGS)).toEqual({ max: { columns: 1000, rows: 1000 }, min: 1 });
        expect(getSizeLimits(settings)).toEqual({ max: { columns: 300, rows: 200 }, min: 1 });
        expect(getSizeLimits({ ...settings, shape: 'circle' })).toEqual({ max: { columns: 200, rows: 200 }, min: 3 });
    });
});
