import PipetteIcon from '@lucide/svelte/icons/pipette';
import type { EditorView } from '../editorView.svelte';
import type { EditorTool, ToolPointer } from './editorTool';
import { m } from '$lib/generated/paraglide/messages.js';
import type { PatternProject } from '$lib/project/patternProject.svelte';

/** Takes the color of a stitch for the pencil. */
export class PickTool implements EditorTool {
    readonly cursor = 'crosshair';
    readonly hasPencilOptions = false;
    readonly icon = PipetteIcon;
    readonly key = 'i';
    readonly label = m.tool_pick;
    readonly name = 'pick';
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
     * Takes the color under the pointer.
     * @param pointer The state of the pointer.
     */
    onPress({ point }: ToolPointer): void {
        const cell = this.#view.getCellAt(point.x, point.y);
        if (cell !== undefined) {
            this.#project.pickColor(cell);
        }
    }
}
