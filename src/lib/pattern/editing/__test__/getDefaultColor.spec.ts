import { describe, expect, it } from 'vitest';
import { getDefaultColor } from '../getDefaultColor';

describe('getDefaultColor', () => {
    it('should choose the most used color that can be seen on the fabric', () => {
        const palette = [
            { count: 90, hex: '#FFFFFF' },
            { count: 50, hex: '#F5F0F0' },
            { count: 5, hex: '#0000FF' },
            { count: 20, hex: '#F4A742' },
        ];

        expect(getDefaultColor(palette)).toBe('#F4A742');
        expect(getDefaultColor(palette.slice(0, 2))).toBe('#000000');
    });
});
