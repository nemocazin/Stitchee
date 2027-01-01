import type { EditFollower } from '../editHistory.svelte';
import { getCellBounds } from '$lib/pattern/cellBounds';
import { getCell } from '$lib/pattern/cellPosition';
import { EMPTY_CELL, type Pattern } from '$lib/pattern/pattern';

/**
 * A rectangle of cells to select.
 * @property end The position of the cell at the opposite corner.
 * @property isAdding True to keep the cells that are already selected.
 * @property start The position of the cell where the selection starts.
 */
export type SelectionArea = {
    end: number;
    isAdding: boolean;
    start: number;
};

/**
 * The stitches selected by the user.
 * @property anchor The cell from which the selection can be extended, if any.
 * @property cells The positions of the selected stitches, row by row.
 * @property mask Marks the selected cells with a 1. It is replaced each time the user selects something else.
 */
export class StitchSelection {
    #anchor = $state.raw<number>();
    #mask = $state.raw<Uint8Array>();

    readonly #getPattern: () => Pattern | undefined;

    // A selected stitch can disappear, for example when its creation is undone.
    readonly cells = $derived.by(() => this.#listCells());

    /**
     * Creates an empty selection.
     * @param getPattern Gives the current pattern, or undefined if there is none.
     */
    constructor(getPattern: () => Pattern | undefined) {
        this.#getPattern = getPattern;
    }

    get anchor(): number | undefined {
        return this.#anchor;
    }

    get mask(): Uint8Array | undefined {
        return this.#mask;
    }

    /**
     * Selects the stitches of a rectangle. Empty cells cannot be selected.
     * @details When a single cell is added while it is already selected, it is unselected instead.
     * @param area The rectangle to select.
     */
    select({ end, isAdding, start }: SelectionArea): void {
        const pattern = this.#getPattern();
        if (!pattern) {
            return;
        }

        const { columns, stitchCodes } = pattern;
        let mask = new Uint8Array(stitchCodes.length);
        if (isAdding && this.#mask) {
            mask = this.#mask.slice();
        }

        if (start === end && mask[start] === 1) {
            mask[start] = 0;
        } else {
            const { bottom, left, right, top } = getCellBounds([start, end], columns);
            for (let row = top; row < bottom; row += 1) {
                for (let column = left; column < right; column += 1) {
                    const cell = getCell({ column, row }, columns);
                    if (stitchCodes[cell] !== EMPTY_CELL) {
                        mask[cell] = 1;
                    }
                }
            }
        }
        this.#mask = mask;
        this.#anchor = start;
    }

    /**
     * Selects some stitches instead of the current ones.
     * @param cells The positions of the stitches, row by row.
     */
    selectCells(cells: number[]): void {
        const mask = new Uint8Array(this.#getPattern()?.stitchCodes.length ?? 0);
        for (const cell of cells) {
            mask[cell] = 1;
        }
        this.#mask = mask;
        this.#anchor = cells[0];
    }

    /**
     * Goes back to a previous selection.
     * @param mask The mask of this selection.
     */
    restore(mask: Uint8Array | undefined): void {
        const anchor = mask?.indexOf(1) ?? -1;
        this.#mask = mask;
        this.#anchor = undefined;
        if (anchor !== -1) {
            this.#anchor = anchor;
        }
    }

    /**
     * Makes the selection follow an edit that has changed it, when this edit is undone or applied again.
     * @details Nothing happens if the user has selected something else since.
     * @param oldMask The mask before the edit. The current one is the mask after the edit.
     * @returns What the history must do.
     */
    followEdit(oldMask: Uint8Array | undefined): EditFollower {
        const newMask = this.#mask;
        return {
            onRedo: () => {
                this.#replace(oldMask, newMask);
            },
            onUndo: () => {
                this.#replace(newMask, oldMask);
            },
        };
    }

    /**
     * Checks if a cell contains a selected stitch.
     * @param cell The position of the cell.
     * @returns False if the cell is empty or not selected.
     */
    isSelected(cell: number): boolean {
        const stitchCode = this.#getPattern()?.stitchCodes[cell] ?? EMPTY_CELL;
        return this.#mask?.[cell] === 1 && stitchCode !== EMPTY_CELL;
    }

    /** Unselects all the stitches. */
    clear(): void {
        this.#mask = undefined;
        this.#anchor = undefined;
    }

    /**
     * Replaces a selection with another one, if it is still the current one.
     * @param mask The mask of the selection to replace. Without any, nothing is selected.
     * @param newMask The mask of the new selection.
     */
    #replace(mask: Uint8Array | undefined, newMask: Uint8Array | undefined): void {
        if (mask && this.#mask === mask) {
            this.restore(newMask);
        }
    }

    /**
     * Lists the selected cells that still contain a stitch.
     * @returns The positions of the cells, row by row.
     */
    #listCells(): number[] {
        const stitchCodes = this.#getPattern()?.stitchCodes;
        const cells: number[] = [];
        this.#mask?.forEach((mark, cell) => {
            if (mark === 1 && (stitchCodes?.[cell] ?? EMPTY_CELL) !== EMPTY_CELL) {
                cells.push(cell);
            }
        });
        return cells;
    }
}
