import { describe, expect, it } from 'vitest';
import { EMPTY_CELL } from '../../pattern';
import { createBlankPattern } from '../createBlankPattern';

describe('createBlankPattern', () => {
    it('should create an empty pattern', () => {
        const pattern = createBlankPattern(50, 'circle');

        expect(pattern).toMatchObject({ columns: 50, palette: [], rows: 50, shape: 'circle' });
        expect(pattern.stitchCodes).toHaveLength(2500);
        expect(pattern.stitchCodes.every(code => code === EMPTY_CELL)).toBe(true);
    });
});
