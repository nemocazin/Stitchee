import type { EditHistory } from '../editHistory.svelte';
import type { StitchSelection } from './stitchSelection.svelte';
import { createPasteEdit } from '$lib/pattern/editing/pasteEdit';
import { copyStitches, listPastedCells, placeClip, type StitchClip } from '$lib/pattern/editing/stitchClip';

/**
 * The stitches copied by the user.
 * @details They are kept when the pattern is created again, so they can be pasted in another one.
 * @property isEmpty True if nothing has been copied yet.
 */
export class StitchClipboard {
    #clip: StitchClip | undefined;

    readonly #history: EditHistory;
    readonly #selection: StitchSelection;

    /**
     * Creates an empty clipboard.
     * @param history The pattern in which the stitches are copied and pasted.
     * @param selection The selected stitches.
     */
    constructor(history: EditHistory, selection: StitchSelection) {
        this.#history = history;
        this.#selection = selection;
    }

    get isEmpty(): boolean {
        return this.#clip === undefined;
    }

    /** Copies the selected stitches. Without any, the previous copy is kept. */
    copy(): void {
        const { pattern } = this.#history;
        const { cells } = this.#selection;
        if (pattern && cells.length > 0) {
            this.#clip = copyStitches(pattern, cells);
        }
    }

    /**
     * Pastes the copied stitches, then selects them.
     * @param cell The position of the cell that receives their top left corner.
     */
    paste(cell: number): void {
        const { pattern } = this.#history;
        const clip = this.#clip;
        if (pattern && clip) {
            const placement = placeClip(pattern, clip, cell);
            const { mask } = this.#selection;
            this.#selection.selectCells(listPastedCells(pattern, clip, placement));
            this.#history.edit(
                currentPattern => createPasteEdit(currentPattern, clip, placement),
                undefined,
                this.#selection.followEdit(mask),
            );
        }
    }
}
