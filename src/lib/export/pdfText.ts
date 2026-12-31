/** Spaces that the fonts of a PDF do not have, such as the one between the thousands in French. */
const NARROW_SPACES = /[\u2009\u202F]/g;

/** Characters that the fonts of a PDF do not have, since they only contain the ones of Western Europe. */
const UNKNOWN_CHARACTERS = /[^\u0020-\u007E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u0152\u0153]/gu;

/**
 * Prepares a text for a PDF.
 * @param text The text to write.
 * @returns The text, in which the characters that cannot be written are replaced by an underscore.
 */
export function toPdfText(text: string): string {
    return text.normalize('NFC').replace(NARROW_SPACES, '\u00A0').replace(UNKNOWN_CHARACTERS, '_');
}
