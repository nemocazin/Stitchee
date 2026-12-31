import { recolorPattern } from '$lib/pattern/editing/recolorPattern';
import type { Pattern, PatternColor } from '$lib/pattern/pattern';

/**
 * The colors of an image that the user has replaced.
 * @details They are applied again each time a pattern is created from the same image with other settings.
 */
export class Recoloring {
    // New colors, by original color.
    readonly #newColors = new Map<string, string>();

    // Palette of the last created pattern, before and after the new colors are applied.
    #originalPalette: PatternColor[] = [];
    #initialPalette: PatternColor[] = [];

    /**
     * Applies the colors of the user to a pattern that has just been created.
     * @param pattern The pattern, with the colors of the image. It is not modified.
     * @returns The pattern to edit.
     */
    apply(pattern: Pattern): Pattern {
        const newPattern = recolorPattern(pattern, this.#newColors);
        this.#originalPalette = pattern.palette;
        this.#initialPalette = newPattern.palette;
        return newPattern;
    }

    /**
     * Remembers the colors that the user has changed since the pattern was created, before it is replaced.
     * @param palette The current palette of the pattern.
     */
    save(palette: PatternColor[]): void {
        for (const [index, { hex: originalHex }] of this.#originalPalette.entries()) {
            const hex = palette[index]?.hex;
            if (hex !== undefined && hex !== this.#initialPalette[index]?.hex) {
                this.#newColors.set(originalHex, hex);
            }
        }
        this.#forgetPalettes();
    }

    /** Forgets all the colors of the user, since another image does not have the same ones. */
    clear(): void {
        this.#newColors.clear();
        this.#forgetPalettes();
    }

    /** Forgets the last created pattern. The next one can be blank, without any original color. */
    #forgetPalettes(): void {
        this.#originalPalette = [];
        this.#initialPalette = [];
    }
}
