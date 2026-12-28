import SelectIcon from '@lucide/svelte/icons/mouse-pointer-2';
import type { EditorView } from '../editorView.svelte';
import type { EditorTool, ToolPointer } from './editorTool';
import { m } from '$lib/generated/paraglide/messages.js';
import { getCellBounds, type CellBounds } from '$lib/pattern/cellBounds';
import type { PatternProject } from '$lib/project/patternProject.svelte';
import type { SelectionArea } from '$lib/project/stitchSelection.svelte';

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
 * Selects the stitches of a rectangle.
 * @details As in a text editor, Ctrl adds cells to the selection, and Shift extends it from its first cell.
 */
export class SelectTool implements EditorTool {
    readonly cursor = 'default';
    readonly hasPencilOptions = false;
    readonly icon = SelectIcon;
    readonly label = m.tool_select;
    readonly name = 'select';
    readonly usesPencilColor = false;

    #marquee = $state.raw<Marquee>();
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

    get area(): CellBounds | undefined {
        const { pattern } = this.#project;
        if (!pattern || this.#marquee?.hasReachedPattern !== true) {
            return undefined;
        }
        return getCellBounds([this.#marquee.start, this.#marquee.end], pattern.columns);
    }

    /**
     * Starts a rectangle.
     * @param pointer The state of the pointer.
     */
    onPress({ isCommandPressed, isShiftPressed, point }: ToolPointer): void {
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
     * Changes the last corner of the rectangle.
     * @param pointer The state of the pointer.
     */
    onMove({ point }: ToolPointer): void {
        if (this.#marquee) {
            this.#marquee = {
                ...this.#marquee,
                end: this.#view.getClosestCell(point.x, point.y),
                hasReachedPattern:
                    this.#marquee.hasReachedPattern || this.#view.getCellAt(point.x, point.y) !== undefined,
            };
        }
    }

    /** Selects the rectangle, or unselects everything after a click outside of the pattern. */
    onRelease(): void {
        const marquee = this.#marquee;
        this.#marquee = undefined;
        if (marquee?.hasReachedPattern === true) {
            this.#project.selection.select(marquee);
        } else if (marquee && !marquee.isAdding && !marquee.isExtending) {
            this.#project.selection.clear();
        }
    }

    /** Forgets the rectangle. */
    onCancel(): void {
        this.#marquee = undefined;
    }

    /** Unselects everything, since the selection is only used by this tool. */
    onLeave(): void {
        this.#project.selection.clear();
    }
}
