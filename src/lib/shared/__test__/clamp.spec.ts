import { describe, expect, it } from 'vitest';
import { clamp } from '../clamp';

describe('clamp', () => {
    it('should keep a value between its limits', () => {
        expect(clamp(5, 0, 10)).toBe(5);
        expect(clamp(-5, 0, 10)).toBe(0);
        expect(clamp(15, 0, 10)).toBe(10);
        expect(clamp(5, 0, -10)).toBe(0);
    });
});
