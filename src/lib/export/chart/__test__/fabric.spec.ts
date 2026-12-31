import { describe, expect, it } from 'vitest';
import { getFinishedSize } from '../fabric';

describe('getFinishedSize', () => {
    it('should depend on the fabric', () => {
        expect(getFinishedSize({ columns: 140, rows: 70 }, 14)).toEqual({ height: 12.7, width: 25.4 });
        expect(getFinishedSize({ columns: 50, rows: 50 }, 18)).toEqual({ height: 7.1, width: 7.1 });
    });
});
