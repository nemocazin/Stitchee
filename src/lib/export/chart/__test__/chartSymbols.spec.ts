import { describe, expect, it } from 'vitest';
import { getChartSymbol } from '../chartSymbols';

describe('getChartSymbol', () => {
    it('should give a different symbol to each color', () => {
        const symbols = Array.from({ length: 300 }, (_, index) => JSON.stringify(getChartSymbol(index)));
        expect(new Set(symbols).size).toBe(300);
    });

    it('should only use shapes that fit in a cell', () => {
        for (let index = 0; index < 100; index += 1) {
            const symbol = getChartSymbol(index);
            if ('points' in symbol) {
                expect(symbol.points.flat().every(value => Math.abs(value) <= 1)).toBe(true);
            } else {
                expect(symbol.text).toMatch(/^[A-Z2-9]\d?$/);
            }
        }
    });
});
