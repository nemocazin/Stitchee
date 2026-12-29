import { describe, expect, it } from 'vitest';
import { groupColors } from '../groupColors';

const PALETTE = [
    { count: 5, hex: '#FF0000' },
    { count: 3, hex: '#0000FF' },
    { count: 2, hex: '#FF0000' },
    { count: 0, hex: '#00FF00' },
];

describe('groupColors', () => {
    it('should add up the stitches of the same color, and ignore unused colors', () => {
        expect(groupColors(PALETTE)).toEqual([
            { count: 7, hex: '#FF0000', index: 0, indexes: [0, 2] },
            { count: 3, hex: '#0000FF', index: 1, indexes: [1] },
        ]);
    });

    it('should keep the edited color apart', () => {
        expect(groupColors(PALETTE, [2])).toEqual([
            { count: 5, hex: '#FF0000', index: 0, indexes: [0] },
            { count: 3, hex: '#0000FF', index: 1, indexes: [1] },
            { count: 2, hex: '#FF0000', index: 2, indexes: [2] },
        ]);
    });
});
