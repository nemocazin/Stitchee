import { describe, expect, it } from 'vitest';
import { toPdfText } from '../pdfText';

describe('toPdfText', () => {
    it('should keep the characters of French, and replace the narrow spaces', () => {
        expect(toPdfText('Forêt d’été – 1\u202F200 points × œuf')).toBe('Forêt d’été – 1\u00A0200 points × œuf');
        expect(toPdfText('e\u0301te\u0301')).toBe('été');
    });

    it('should replace the characters that cannot be written', () => {
        expect(toPdfText('chat 猫 🐈')).toBe('chat _ _');
    });
});
