import { describe, expect, it } from 'vitest';
import { formatDuration, formatFileSize } from '../log';

describe('formatFileSize', () => {
    it('should choose the unit', () => {
        expect(formatFileSize(0)).toBe('0 KB');
        expect(formatFileSize(1_200)).toBe('2 KB');
        expect(formatFileSize(3_662_224)).toBe('3.7 MB');
    });
});

describe('formatDuration', () => {
    it('should give the time since the start', () => {
        expect(formatDuration(performance.now() - 100)).toMatch(/^1\d\d ms$/);
    });
});
