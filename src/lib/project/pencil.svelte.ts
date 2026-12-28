import { getDefaultColor } from '$lib/pattern/editing/getDefaultColor';
import type { PatternColor, Stitch } from '$lib/pattern/pattern';

/**
 * What the user draws in the pattern.
 * @property color The color of the stitches, as #RRGGBB.
 * @property stitch The type of the stitches.
 */
export class Pencil {
    stitch = $state<Stitch>('cross');

    #pickedColor = $state<string>();

    readonly #getPalette: () => PatternColor[];

    // Until the user picks a color, the pencil follows the colors of the pattern.
    readonly color = $derived.by(() => this.#pickedColor ?? getDefaultColor(this.#getPalette()));

    /**
     * Creates the pencil.
     * @param getPalette Gives the colors of the current pattern.
     */
    constructor(getPalette: () => PatternColor[]) {
        this.#getPalette = getPalette;
    }

    /**
     * Changes the color of the pencil.
     * @param hex The new color, as #RRGGBB.
     */
    pickColor(hex: string): void {
        this.#pickedColor = hex;
    }

    /**
     * Keeps the pencil on the same color when this color is changed in the pattern.
     * @param oldHex The color before the change, as #RRGGBB.
     * @param newHex The color after the change, as #RRGGBB.
     */
    followColor(oldHex: string, newHex: string): void {
        if (this.#pickedColor === oldHex) {
            this.#pickedColor = newHex;
        }
    }

    /** Selects the default stitch and color. */
    reset(): void {
        this.stitch = 'cross';
        this.#pickedColor = undefined;
    }
}
