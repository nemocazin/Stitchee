import PencilIcon from '@lucide/svelte/icons/pencil';
import type { EditorView } from '../editorView.svelte';
import type { EditorTool } from './editorTool';
import { StrokeTool } from './strokeTool';
import { m } from '$lib/generated/paraglide/messages.js';
import type { Mirror } from '$lib/pattern/editing/mirrorStitches';
import type { PatternProject } from '$lib/project/patternProject.svelte';

/** Draws with the stitch and the color of the pencil. */
export class DrawTool extends StrokeTool implements EditorTool {
    readonly hasPencilOptions = true;
    readonly icon = PencilIcon;
    readonly key = 'b';
    readonly label = m.tool_draw;
    readonly name = 'draw';
    readonly usesPencilColor = true;

    readonly #project: PatternProject;

    /**
     * Creates the tool.
     * @param project The project to edit.
     * @param view The view of the pattern.
     */
    constructor(project: PatternProject, view: EditorView) {
        super(view);
        this.#project = project;
    }

    get mirror(): Mirror {
        return this.#project.pencil.mirror;
    }

    /**
     * Draws in the cells of the stroke.
     * @param cells The positions of the cells.
     * @param group Identifies the stroke, so that it is undone at once.
     */
    protected changeCells(cells: number[], group: symbol): void {
        this.#project.draw(cells, group);
    }
}
