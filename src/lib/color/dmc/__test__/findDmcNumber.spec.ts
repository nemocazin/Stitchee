import { describe, expect, it } from 'vitest';
import { DMC_COLORS } from '../dmcColors';
import { findDmcNumber } from '../findDmcNumber';

describe('findDmcNumber', () => {
    it('should find each thread from its own color', () => {
        expect(DMC_COLORS).toHaveLength(489);
        expect(DMC_COLORS.filter(([number, hex]) => findDmcNumber(hex) !== number)).toEqual([]);
    });

    it('should find the closest thread of another color', () => {
        expect(findDmcNumber('#010101')).toBe('310');
        expect(findDmcNumber('#FEFEFE')).toBe('B5200');
    });
});
