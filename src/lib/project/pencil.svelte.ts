import { getDefaultColor } from '$lib/pattern/editing/getDefaultColor';
import { groupColors } from '$lib/pattern/editing/groupColors';
import { NO_MIRROR, type Mirror } from '$lib/pattern/editing/mirrorStitches';
import type { PatternColor, Stitch } from '$lib/pattern/pattern';

/**
 * What the user draws in the pattern.
 * @property color The color of the stitches, as #RRGGBB.
 * @property mirror The directions in which the drawing is reflected.
 * @property stitch The type of the stitches.
 */
export class Pencil {
    mirror = $state.raw<Mirror>(NO_MIRROR);
    stitch = $state<Stitch>('cross');

    #pickedColor = $state<string>();

    // The last changes of a color, and whether the pencil had this color before them.
    #followedGroup: symbol | undefined;
    #isFollowing = false;

    readonly #getPalette: () => PatternColor[];

    // Until the user picks a color, the pencil follows the colors of the pattern.
    readonly color = $derived.by(() => this.#pickedColor ?? getDefaultColor(groupColors(this.#getPalette())));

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
     * @details A picker can go through the color of the pencil while it changes another one.
     * So only the color before all the changes of the group matters.
     * @param oldHex The color before the change, as #RRGGBB.
     * @param newHex The color after the change, as #RRGGBB.
     * @param group Identifies the changes that are undone together, if any.
     */
    followColor(oldHex: string, newHex: string, group?: symbol): void {
        if (group === undefined || group !== this.#followedGroup) {
            this.#followedGroup = group;
            this.#isFollowing = this.#pickedColor === oldHex;
        }
        if (this.#isFollowing) {
            this.#pickedColor = newHex;
        }
    }

    /** Selects the default stitch and color, without any mirror. */
    reset(): void {
        this.mirror = NO_MIRROR;
        this.stitch = 'cross';
        this.#pickedColor = undefined;
    }
}
