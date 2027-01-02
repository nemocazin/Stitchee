import SelectIcon from '@lucide/svelte/icons/mouse-pointer-2';
import type { EditorView } from '../editorView.svelte';
import type { EditorTool, ToolPointer } from './editorTool';
import { m } from '$lib/generated/paraglide/messages.js';
import { getCellBounds, type CellBounds } from '$lib/pattern/cellBounds';
import { getCellPosition } from '$lib/pattern/cellPosition';
import type { PatternProject } from '$lib/project/patternProject.svelte';
import type { SelectionArea } from '$lib/project/selection/stitchSelection.svelte';

/**
 * The rectangle to select while the pointer is pressed.
 * @property hasReachedPattern False as long as the pointer has stayed outside of the pattern.
 * @property isExtending True if the rectangle starts from the previous selection.
 */
type Marquee = SelectionArea & {
    hasReachedPattern: boolean;
    isExtending: boolean;
};

/**
 * Selects the stitches of a rectangle, and moves the selected ones.
 * @details As in a text editor, Ctrl adds cells to the selection, and Shift extends it from its first cell.
 */
export class SelectTool implements EditorTool {
    readonly hasPencilOptions = false;
    readonly icon = SelectIcon;
    readonly key = 'v';
    readonly label = m.tool_select;
    readonly name = 'select';
    readonly usesPencilColor = false;

    #marquee = $state.raw<Marquee>();

    // The cell under the pointer if a click there would move the selection, whether it is selected or not.
    #hoveredCell = $state.raw<number>();

    // The selected cell that is being moved, where the pointer was pressed.
    #grabbedCell: number | undefined;

    readonly #project: PatternProject;
    readonly #view: EditorView;

    /**
     * Creates the tool.
     * @param project The project that contains the selection.
     * @param view The view of the pattern.
     */
    constructor(project: PatternProject, view: EditorView) {
        this.#project = project;
        this.#view = view;
    }

    get cursor(): 'default' | 'move' {
        const { mover, selection } = this.#project;
        const isOverSelection = this.#hoveredCell !== undefined && selection.isSelected(this.#hoveredCell);
        if (mover.isMoving || (isOverSelection && !this.#marquee)) {
            return 'move';
        }
        return 'default';
    }

    get area(): CellBounds | undefined {
        const { pattern } = this.#project;
        if (!pattern || this.#marquee?.hasReachedPattern !== true) {
            return undefined;
        }
        return getCellBounds([this.#marquee.start, this.#marquee.end], pattern.columns);
    }

    /**
     * Shows that the stitch under the pointer can be moved.
     * @param pointer The state of the pointer.
     */
    onHover(pointer: ToolPointer): void {
        this.#hoveredCell = this.#findMovableCell(pointer);
    }

    /**
     * Takes the selection, or starts a rectangle outside of it.
     * @param pointer The state of the pointer.
     */
    onPress(pointer: ToolPointer): void {
        const { mover, selection } = this.#project;
        const { isCommandPressed, isShiftPressed, point } = pointer;
        const movableCell = this.#findMovableCell(pointer);
        if (movableCell !== undefined && selection.isSelected(movableCell)) {
            this.#grabbedCell = movableCell;
            mover.start();
            return;
        }

        const cell = this.#view.getClosestCell(point.x, point.y);
        let start = cell;
        if (isShiftPressed) {
            start = this.#project.selection.anchor ?? cell;
        }
        this.#marquee = {
            end: cell,
            hasReachedPattern: this.#view.getCellAt(point.x, point.y) !== undefined,
            isAdding: isCommandPressed,
            isExtending: isShiftPressed,
            start,
        };
    }

    /**
     * Moves the selection, or changes the last corner of the rectangle.
     * @param pointer The state of the pointer.
     */
    onMove(pointer: ToolPointer): void {
        const { point } = pointer;
        this.onHover(pointer);
        if (this.#grabbedCell !== undefined) {
            this.#moveSelection(this.#grabbedCell, this.#view.getClosestCell(point.x, point.y));
        } else if (this.#marquee) {
            this.#marquee = {
                ...this.#marquee,
                end: this.#view.getClosestCell(point.x, point.y),
                hasReachedPattern:
                    this.#marquee.hasReachedPattern || this.#view.getCellAt(point.x, point.y) !== undefined,
            };
        }
    }

    /** Leaves the selection where it is, selects the rectangle, or unselects everything after a click outside. */
    onRelease(): void {
        if (this.#grabbedCell !== undefined) {
            this.#releaseSelection(this.#grabbedCell);
            return;
        }

        const marquee = this.#marquee;
        this.#marquee = undefined;
        if (marquee?.hasReachedPattern === true) {
            this.#project.selection.select(marquee);
        } else if (marquee && !marquee.isAdding && !marquee.isExtending) {
            this.#project.selection.clear();
        }
    }

    /** Puts the selection back to its place, or forgets the rectangle. */
    onCancel(): void {
        this.#project.mover.cancel();
        this.#grabbedCell = undefined;
        this.#marquee = undefined;
    }

    /** Puts the selection back to its place if it is being moved, then unselects everything. */
    onClear(): void {
        this.onCancel();
        this.#project.selection.clear();
    }

    /**
     * Finds the cell that would be moved if it was selected.
     * @param pointer The state of the pointer.
     * @returns The cell under the pointer. With Ctrl and Shift, there is none since they change the selection.
     */
    #findMovableCell({ isCommandPressed, isShiftPressed, point }: ToolPointer): number | undefined {
        if (isCommandPressed || isShiftPressed) {
            return undefined;
        }
        return this.#view.getCellAt(point.x, point.y);
    }

    /**
     * Moves the selection along with the pointer.
     * @param start The cell where the pointer was pressed.
     * @param end The cell where it is now.
     */
    #moveSelection(start: number, end: number): void {
        const columns = this.#project.pattern?.columns ?? 1;
        const startPosition = getCellPosition(start, columns);
        const endPosition = getCellPosition(end, columns);
        this.#project.mover.moveTo({
            columns: endPosition.column - startPosition.column,
            rows: endPosition.row - startPosition.row,
        });
    }

    /**
     * Leaves the selection where it is. After a simple click, only the clicked stitch stays selected.
     * @param cell The cell where the pointer was pressed.
     */
    #releaseSelection(cell: number): void {
        const { mover, selection } = this.#project;
        if (!mover.isMoving) {
            selection.select({ end: cell, isAdding: false, start: cell });
        }
        mover.end();
        this.#grabbedCell = undefined;
    }
}
