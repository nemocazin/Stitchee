import BucketIcon from '@lucide/svelte/icons/paint-bucket';
import type { EditorView } from '../editorView.svelte';
import type { EditorTool, ToolPointer } from './editorTool';
import { m } from '$lib/generated/paraglide/messages.js';
import type { PatternProject } from '$lib/project/patternProject.svelte';

/** Fills all the cells of a color, or the whole pattern with Shift. */
export class FillTool implements EditorTool {
    readonly cursor = 'crosshair';
    readonly hasPencilOptions = true;
    readonly icon = BucketIcon;
    readonly key = 'g';
    readonly label = m.tool_fill;
    readonly name = 'fill';
    readonly usesPencilColor = true;

    readonly #project: PatternProject;
    readonly #view: EditorView;

    /**
     * Creates the tool.
     * @param project The project to edit.
     * @param view The view of the pattern.
     */
    constructor(project: PatternProject, view: EditorView) {
        this.#project = project;
        this.#view = view;
    }

    /**
     * Fills the color under the pointer, or everything.
     * @param pointer The state of the pointer.
     */
    onPress({ isShiftPressed, point }: ToolPointer): void {
        const cell = this.#view.getCellAt(point.x, point.y);
        if (cell === undefined) {
            return;
        }
        if (isShiftPressed) {
            this.#project.fill();
        } else {
            this.#project.fillColor(cell);
        }
    }
}
