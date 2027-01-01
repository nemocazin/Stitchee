import type { EditHistory } from '../editHistory.svelte';
import type { StitchSelection } from './stitchSelection.svelte';
import { createMoveEdit, limitOffset, moveCells, type CellOffset } from '$lib/pattern/editing/moveEdit';

const NO_OFFSET: CellOffset = { columns: 0, rows: 0 };

/**
 * A move in progress.
 * @property cells The positions of the stitches before the move.
 * @property group Identifies the move, so that it is undone at once.
 * @property mask The selection where the stitches are now.
 * @property offset The distance from the first place of the stitches.
 * @property oldMask The selection before the move.
 */
type Move = {
    cells: number[];
    group: symbol;
    mask: Uint8Array | undefined;
    offset: CellOffset;
    oldMask: Uint8Array | undefined;
};

/**
 * Moves the selected stitches. The selection follows them, even when the move is undone.
 * @property isMoving True from the moment the stitches leave their place, until the move ends.
 */
export class StitchMover {
    #isMoving = $state(false);
    #move: Move | undefined;

    readonly #history: EditHistory;
    readonly #selection: StitchSelection;

    /**
     * Creates a mover.
     * @param history The pattern that contains the stitches.
     * @param selection The selected stitches.
     */
    constructor(history: EditHistory, selection: StitchSelection) {
        this.#history = history;
        this.#selection = selection;
    }

    get isMoving(): boolean {
        return this.#isMoving;
    }

    /** Starts to move the selected stitches. */
    start(): void {
        const { cells, mask } = this.#selection;
        this.#move = { cells, group: Symbol('move'), mask, offset: NO_OFFSET, oldMask: mask };
    }

    /**
     * Moves the stitches from their first place. They are kept on the fabric.
     * @param wantedOffset The distance from their first place, and not from the last one.
     */
    moveTo(wantedOffset: CellOffset): void {
        const move = this.#move;
        const { pattern } = this.#history;

        // The selection is different if something else has been done during the move, such as deleting the stitches.
        if (!move || !pattern || this.#selection.mask !== move.mask) {
            return;
        }

        const { cells, group, oldMask } = move;
        const offset = limitOffset(pattern, cells, wantedOffset);
        if (offset.columns === move.offset.columns && offset.rows === move.offset.rows) {
            return;
        }

        this.#isMoving = true;
        if (offset.columns === 0 && offset.rows === 0) {
            this.#selection.restore(oldMask);
        } else {
            this.#selection.selectCells(moveCells(cells, offset, pattern.columns));
        }
        this.#history.edit(
            currentPattern => createMoveEdit(currentPattern, cells, offset),
            group,
            this.#selection.followEdit(oldMask),
        );
        this.#move = { ...move, mask: this.#selection.mask, offset };
    }

    /** Leaves the stitches where they are. */
    end(): void {
        this.#move = undefined;
        this.#isMoving = false;
    }

    /** Puts the stitches back to their first place. */
    cancel(): void {
        this.moveTo(NO_OFFSET);
        this.end();
    }
}
