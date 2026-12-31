import { describe, expect, it } from 'vitest';
import { EMPTY_CELL } from '../../pattern';
import { createBlankPattern } from '../createBlankPattern';

describe('createBlankPattern', () => {
    it('should create an empty pattern', () => {
        const pattern = createBlankPattern({ columns: 50, rows: 40 }, 'square');

        expect(pattern).toMatchObject({ columns: 50, palette: [], rows: 40, shape: 'square' });
        expect(pattern.stitchCodes).toHaveLength(2000);
        expect(pattern.stitchCodes.every(code => code === EMPTY_CELL)).toBe(true);
    });
});
