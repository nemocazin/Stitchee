import { recolorPattern } from '$lib/pattern/editing/recolorPattern';
import type { Pattern, PatternColor } from '$lib/pattern/pattern';

/**
 * What must be saved to keep the replaced colors. All the colors are written as #RRGGBB.
 * @property initialColors The palette of the last created pattern, with the colors of the user.
 * @property newColors Each replaced color of the image, with its new color.
 * @property originalColors The palette of the last created pattern, with the colors of the image.
 */
export type RecoloringState = {
    initialColors: string[];
    newColors: [originalHex: string, hex: string][];
    originalColors: string[];
};

/**
 * The colors of an image that the user has replaced.
 * @details They are applied again each time a pattern is created from the same image with other settings.
 */
export class Recoloring {
    // New colors, by original color.
    readonly #newColors = new Map<string, string>();

    // Palette of the last created pattern, before and after the new colors are applied.
    #originalColors: string[] = [];
    #initialColors: string[] = [];

    /**
     * Applies the colors of the user to a pattern that has just been created.
     * @param pattern The pattern, with the colors of the image. It is not modified.
     * @returns The pattern to edit.
     */
    apply(pattern: Pattern): Pattern {
        const newPattern = recolorPattern(pattern, this.#newColors);
        this.#originalColors = pattern.palette.map(({ hex }) => hex);
        this.#initialColors = newPattern.palette.map(({ hex }) => hex);
        return newPattern;
    }

    /**
     * Remembers the colors that the user has changed since the pattern was created, before it is replaced.
     * @param palette The current palette of the pattern.
     */
    save(palette: PatternColor[]): void {
        for (const [index, originalHex] of this.#originalColors.entries()) {
            const hex = palette[index]?.hex;
            if (hex !== undefined && hex !== this.#initialColors[index]) {
                this.#newColors.set(originalHex, hex);
            }
        }
        this.#forgetPalettes();
    }

    /**
     * Gives what must be saved with the project.
     * @returns The replaced colors.
     */
    getState(): RecoloringState {
        return {
            initialColors: this.#initialColors,
            newColors: [...this.#newColors],
            originalColors: this.#originalColors,
        };
    }

    /**
     * Uses the replaced colors of a saved project.
     * @param state The colors, as given by `getState`.
     */
    restore({ initialColors, newColors, originalColors }: RecoloringState): void {
        this.#newColors.clear();
        for (const [originalHex, hex] of newColors) {
            this.#newColors.set(originalHex, hex);
        }
        this.#initialColors = initialColors;
        this.#originalColors = originalColors;
    }

    /**
     * Checks if some colors will be applied to the next patterns.
     * @returns True if the user has replaced a color of the image.
     */
    hasColors(): boolean {
        return this.#newColors.size > 0;
    }

    /** Forgets all the colors of the user, since another image does not have the same ones. */
    clear(): void {
        this.#newColors.clear();
        this.#forgetPalettes();
    }

    /** Forgets the last created pattern. The next one can be blank, without any original color. */
    #forgetPalettes(): void {
        this.#originalColors = [];
        this.#initialColors = [];
    }
}
