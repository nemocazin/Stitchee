import { describe, expect, it } from 'vitest';
import { parseHex, toHex } from '../color';
import { fromHsv, toHsv } from '../hsv';

describe('parseHex', () => {
    it('should read a color with or without a #', () => {
        expect(parseHex('#12AbfF')).toBe(0x12abff);
        expect(parseHex(' 00000f ')).toBe(0x0f);
    });

    it.each(['', '#fff', '#12345g', '#1234567'])('should ignore "%s"', text => {
        expect(parseHex(text)).toBeUndefined();
    });
});

describe('toHsv and fromHsv', () => {
    it.each([
        ['red', 0xff0000, { brightness: 1, hue: 0, saturation: 1 }],
        ['green', 0x00ff00, { brightness: 1, hue: 120, saturation: 1 }],
        ['magenta', 0xff00ff, { brightness: 1, hue: 300, saturation: 1 }],
        ['black', 0x000000, { brightness: 0, hue: 0, saturation: 0 }],
        ['white', 0xffffff, { brightness: 1, hue: 0, saturation: 0 }],
    ])('should convert %s', (_name, rgb, hsv) => {
        expect(toHsv(rgb)).toEqual(hsv);
        expect(fromHsv(hsv)).toBe(rgb);
    });

    it('should not change a color converted in both directions', () => {
        // The step is a prime number, so that every channel takes many different values.
        const changedColors: string[] = [];
        for (let rgb = 0; rgb <= 0xffffff; rgb += 997) {
            if (fromHsv(toHsv(rgb)) !== rgb) {
                changedColors.push(toHex(rgb));
            }
        }
        expect(changedColors).toEqual([]);
    });
});
