import { describe, expect, it } from 'vitest';
import en from '../../../../messages/en.json';
import fr from '../../../../messages/fr.json';

/**
 * Lists the values expected by each message.
 * @param messages The messages of a language.
 * @returns The names between braces, by message.
 */
function listParameters(messages: Record<string, string>): Record<string, string[]> {
    return Object.fromEntries(
        Object.entries(messages).map(([key, text]) => [key, (text.match(/\{\w+\}/g) ?? []).sort()]),
    );
}

describe('messages', () => {
    it('should all be translated in French, with the same parameters', () => {
        expect(listParameters(fr)).toEqual(listParameters(en));
        expect(Object.values(fr)).not.toContain('');
    });
});
