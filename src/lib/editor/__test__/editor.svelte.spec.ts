import { beforeEach, describe, expect, it } from 'vitest';
import { Editor } from '../editor.svelte';
import type { ToolPointer } from '../tools/editorTool';
import type { LoadedImage } from '$lib/image/loadImage';
import { getStitchCode } from '$lib/pattern/pattern';
import { PatternProject } from '$lib/project/patternProject.svelte';

/**
 * Creates an image with a red half and a blue half.
 * @returns The image, 20 pixels wide and 10 pixels high.
 */
async function createImage(): Promise<LoadedImage> {
    const canvas = new OffscreenCanvas(20, 10);
    const context = canvas.getContext('2d');
    if (context) {
        context.fillStyle = '#ff0000';
        context.fillRect(0, 0, 10, 10);
        context.fillStyle = '#0000ff';
        context.fillRect(10, 0, 10, 10);
    }
    return { bitmap: await createImageBitmap(canvas), file: await canvas.convertToBlob() };
}

/**
 * Creates the state of a pointer in the middle of a cell.
 * @param column The column of the cell.
 * @param row The row of the cell.
 * @param change What is different from a simple pointer.
 * @returns The state of the pointer.
 */
function createPointer(column: number, row: number, change: Partial<ToolPointer> = {}): ToolPointer {
    // The cells are 10 pixels wide, and there is a margin of 40 pixels around the pattern, and of 72 pixels at the top.
    const point = { x: 45 + column * 10, y: 77 + row * 10 };
    return { isCommandPressed: false, isShiftPressed: false, movement: { x: 0, y: 0 }, point, ...change };
}

describe('Editor', () => {
    let editor: Editor;
    let project: PatternProject;

    /**
     * Uses the selected tool between two cells.
     * @param start The pointer when it is pressed.
     * @param end The pointer when it is released.
     */
    function drag(start: ToolPointer, end = start): void {
        editor.press(start, false);
        editor.move(end);
        editor.release();
    }

    /**
     * Counts the stitches of a color.
     * @param hex The color, as #RRGGBB.
     * @returns The number of stitches.
     */
    function countStitches(hex: string): number {
        return project.pattern?.palette.find(color => color.hex === hex)?.count ?? 0;
    }

    beforeEach(async () => {
        project = new PatternProject();
        project.startFromImage(await createImage(), 'flag.png');
        editor = new Editor(project);
        editor.view.width = 280;
        editor.view.height = 212;
    });

    it('should paste from the cell under the pointer, then use the select tool', () => {
        editor.selectTool('select');
        drag(createPointer(0, 0), createPointer(2, 2));
        project.clipboard.copy();

        editor.selectTool('draw');
        editor.move(createPointer(15, 5));
        editor.paste();
        expect(editor.tool.name).toBe('select');
        expect(project.selection.cells).toEqual([115, 116, 117, 135, 136, 137, 155, 156, 157]);
        expect(countStitches('#FF0000')).toBe(109);

        // Without the pointer, the middle of the pattern is used.
        editor.leave();
        editor.paste();
        expect(project.selection.cells).toEqual([110, 111, 112, 130, 131, 132, 150, 151, 152]);
    });

    it('should select a tool with its key', () => {
        // Each tool has its own key.
        expect(new Set(editor.tools.map(({ key }) => key)).size).toBe(editor.tools.length);
        for (const { key, name } of editor.tools) {
            editor.selectToolByKey(key);
            expect(editor.tool.name).toBe(name);
        }
        editor.selectToolByKey('?');
        expect(editor.tool.name).toBe('ruler');
    });

    it('should keep what the tool shows when its key is pressed again', () => {
        editor.selectTool('select');
        drag(createPointer(0, 0), createPointer(2, 2));
        editor.selectToolByKey('v');
        expect(project.selection.cells).toHaveLength(9);
        editor.selectToolByKey('b');
        expect(project.selection.cells).toEqual([]);
    });

    it('should not change the tool while it is used', () => {
        editor.selectTool('draw');
        editor.press(createPointer(0, 0), false);
        editor.selectToolByKey('e');
        expect(editor.tool.name).toBe('draw');
        editor.release();
        editor.selectToolByKey('e');
        expect(editor.tool.name).toBe('erase');
    });

    it('should move the pattern', () => {
        expect(editor.currentTool.cursor).toBe('grab');
        editor.press(createPointer(0, 0), false);
        expect(editor.currentTool.cursor).toBe('grabbing');
        editor.move(createPointer(1, 2, { movement: { x: 10, y: 20 } }));
        editor.release();
        expect(editor.currentTool.cursor).toBe('grab');
        expect(editor.view.offset).toEqual({ x: 10, y: 20 });

        // The pointer is no longer pressed.
        editor.move(createPointer(3, 3, { movement: { x: 10, y: 10 } }));
        expect(editor.view.offset).toEqual({ x: 10, y: 20 });
    });

    it('should move the pattern with the right button, whatever the tool', () => {
        for (const { name } of editor.tools) {
            editor.selectTool(name);
            editor.press(createPointer(0, 0), true);
            expect(editor.currentTool.name).toBe('move');
            editor.move(createPointer(0, 0, { movement: { x: 1, y: 0 } }));
            editor.release();
            expect(editor.currentTool.name).toBe(name);
        }
        expect(editor.view.offset.x).toBe(editor.tools.length);
        expect(project.history.canUndo).toBe(false);
        expect(project.selection.cells).toEqual([]);
    });

    it('should erase all the cells crossed by the pointer, and undo them at once', () => {
        editor.selectTool('erase');
        drag(createPointer(0, 0), createPointer(4, 0));
        expect(countStitches('#FF0000')).toBe(95);
        project.history.undo();
        expect(countStitches('#FF0000')).toBe(100);
    });

    it('should draw with the picked color', () => {
        editor.selectTool('pick');
        drag(createPointer(15, 0));
        editor.selectTool('draw');
        drag(createPointer(0, 0), createPointer(0, 3));
        expect(countStitches('#0000FF')).toBe(104);
    });

    it('should reflect the drawing in the mirror, and undo it at once', () => {
        project.pencil.pickColor('#00FF00');
        project.pencil.mirror = { isHorizontal: true, isVertical: true };
        editor.selectTool('draw');
        drag(createPointer(0, 0), createPointer(2, 0));
        expect(countStitches('#00FF00')).toBe(12);
        project.history.undo();
        expect(countStitches('#00FF00')).toBe(0);

        // The other tools do not use the mirror.
        editor.selectTool('erase');
        expect(editor.tool.mirror).toBeUndefined();
        drag(createPointer(0, 0));
        expect(countStitches('#FF0000')).toBe(99);
        expect(countStitches('#0000FF')).toBe(100);
    });

    it('should draw again the cells that are crossed twice in the mirror', () => {
        project.pencil.stitch = 'left';
        project.pencil.mirror = { isHorizontal: true, isVertical: false };
        editor.selectTool('draw');
        editor.press(createPointer(8, 0), false);
        editor.move(createPointer(11, 0));
        expect(project.pattern?.stitchCodes[11]).toBe(getStitchCode('left'));
        expect(project.pattern?.stitchCodes[8]).toBe(getStitchCode('right'));

        // The pointer comes back to the first side.
        editor.move(createPointer(8, 0));
        editor.release();
        expect(project.pattern?.stitchCodes[8]).toBe(getStitchCode('left'));
        expect(project.pattern?.stitchCodes[11]).toBe(getStitchCode('right'));
    });

    it('should fill a color, or everything with Shift', () => {
        project.pencil.pickColor('#00FF00');
        editor.selectTool('fill');
        drag(createPointer(0, 0));
        expect(countStitches('#00FF00')).toBe(100);
        expect(countStitches('#0000FF')).toBe(100);
        drag(createPointer(0, 0, { isShiftPressed: true }));
        expect(countStitches('#00FF00')).toBe(200);
    });

    it('should select a rectangle, then extend it', () => {
        editor.selectTool('select');
        editor.press(createPointer(1, 0), false);
        editor.move(createPointer(2, 1));
        expect(editor.currentTool.area).toEqual({ bottom: 2, left: 1, right: 3, top: 0 });
        expect(project.selection.cells).toEqual([]);
        editor.release();
        expect(editor.currentTool.area).toBeUndefined();
        expect(project.selection.cells).toEqual([1, 2, 21, 22]);

        drag(createPointer(5, 0, { isCommandPressed: true }));
        expect(project.selection.cells).toEqual([1, 2, 5, 21, 22]);
        drag(createPointer(7, 0, { isShiftPressed: true }));
        expect(project.selection.cells).toEqual([5, 6, 7]);

        // A click outside of the pattern only unselects without Ctrl and Shift.
        drag(createPointer(-2, 0, { isCommandPressed: true }));
        expect(project.selection.cells).toEqual([5, 6, 7]);
        drag(createPointer(-2, 0));
        expect(project.selection.cells).toEqual([]);
    });

    it('should move the selected stitches, and undo it at once', () => {
        editor.selectTool('select');
        drag(createPointer(8, 0), createPointer(9, 1));
        editor.move(createPointer(8, 1));
        expect(editor.currentTool.cursor).toBe('move');
        editor.press(createPointer(8, 1), false);
        editor.move(createPointer(10, 2));
        expect(project.mover.isMoving).toBe(true);
        editor.move(createPointer(12, 4));
        editor.release();
        expect(project.mover.isMoving).toBe(false);

        // The stitches over which the pointer has passed are still there.
        expect(project.selection.cells).toEqual([72, 73, 92, 93]);
        expect(countStitches('#FF0000')).toBe(100);
        expect(countStitches('#0000FF')).toBe(96);

        // The selection follows the stitches.
        project.history.undo();
        expect(project.selection.cells).toEqual([8, 9, 28, 29]);
        expect(countStitches('#0000FF')).toBe(100);
        expect(project.history.canUndo).toBe(false);
        project.history.redo();
        expect(project.selection.cells).toEqual([72, 73, 92, 93]);
    });

    it('should only select the clicked stitch of a selection', () => {
        editor.selectTool('select');
        drag(createPointer(0, 0), createPointer(2, 2));
        drag(createPointer(1, 1));
        expect(project.selection.cells).toEqual([21]);
        expect(project.history.canUndo).toBe(false);

        // With Ctrl, the click still changes the selection.
        editor.move(createPointer(1, 1, { isCommandPressed: true }));
        expect(editor.currentTool.cursor).toBe('default');
        drag(createPointer(1, 1, { isCommandPressed: true }));
        expect(project.selection.cells).toEqual([]);
    });

    it('should put the stitches back when the move is interrupted', () => {
        editor.selectTool('select');
        drag(createPointer(0, 0), createPointer(1, 0));
        const { pattern } = project;
        editor.press(createPointer(0, 0), false);
        editor.move(createPointer(5, 5));
        editor.cancel();
        expect(project.pattern).toEqual(pattern);
        expect(project.selection.cells).toEqual([0, 1]);

        // Escape also unselects the stitches, and the pointer does nothing more.
        editor.press(createPointer(0, 0), false);
        editor.move(createPointer(5, 5));
        editor.clear();
        editor.move(createPointer(6, 6));
        editor.release();
        expect(project.pattern).toEqual(pattern);
        expect(project.selection.cells).toEqual([]);
        expect(project.history.canUndo).toBe(false);
    });

    it('should stop moving the stitches once they are deleted', () => {
        editor.selectTool('select');
        drag(createPointer(0, 0), createPointer(1, 0));
        editor.press(createPointer(0, 0), false);
        editor.move(createPointer(5, 5));
        project.eraseSelection();
        const { pattern } = project;
        editor.move(createPointer(8, 8));
        editor.release();
        expect(project.pattern).toBe(pattern);
        expect(project.mover.isMoving).toBe(false);
    });

    it('should not select anything when the pointer is interrupted', () => {
        editor.selectTool('select');
        editor.press(createPointer(1, 0), false);
        editor.cancel();
        expect(editor.currentTool.area).toBeUndefined();
        expect(project.selection.cells).toEqual([]);
    });

    it('should unselect the stitches with another tool', () => {
        editor.selectTool('select');
        drag(createPointer(1, 0));
        editor.selectTool('draw');
        expect(project.selection.cells).toEqual([]);
    });

    it('should measure the distance between two clicked cells', () => {
        editor.selectTool('ruler');
        drag(createPointer(2, 1));
        editor.move(createPointer(5, 1));
        expect(editor.tool.measure).toMatchObject({ end: { column: 5, row: 1 }, start: { column: 2, row: 1 } });
        drag(createPointer(7, 4));
        editor.move(createPointer(0, 0));
        expect(editor.tool.measure).toMatchObject({ end: { column: 7, row: 4 }, start: { column: 2, row: 1 } });

        // Another click starts again.
        drag(createPointer(3, 3));
        expect(editor.tool.measure).toMatchObject({ end: { column: 3, row: 3 }, start: { column: 3, row: 3 } });
        editor.clear();
        expect(editor.tool.measure).toBeUndefined();
        expect(project.history.canUndo).toBe(false);
    });

    it('should measure the distance between two cells joined by dragging', () => {
        editor.selectTool('ruler');
        drag(createPointer(2, 1), createPointer(40, 4));
        editor.move(createPointer(0, 0));
        expect(editor.tool.measure).toMatchObject({ end: { column: 19, row: 4 }, start: { column: 2, row: 1 } });
    });

    it('should keep the ruler inside of a circle', () => {
        // The circle has a diameter of 10 cells, and the view is 280 pixels wide.
        editor.selectTool('ruler');
        drag(createPointer(2, 1), createPointer(5, 4));
        project.changeSettings({ shape: 'circle' });
        expect(editor.tool.measure).toBeUndefined();
        const { cell, origin } = editor.view;

        /**
         * Creates the state of a pointer in the middle of a cell of the circle.
         * @param column The column of the cell.
         * @param row The row of the cell.
         * @returns The state of the pointer.
         */
        function createCirclePointer(column: number, row: number): ToolPointer {
            const point = { x: origin.x + (column + 0.5) * cell, y: origin.y + (row + 0.5) * cell };
            return createPointer(0, 0, { point });
        }

        drag(createCirclePointer(5, 8), createCirclePointer(9, 9));
        expect(editor.tool.measure).toMatchObject({ corner: { column: 7, row: 8 }, end: { column: 7, row: 7 } });

        // The path starts with the vertical part, because the other corner is outside of the circle.
        drag(createCirclePointer(5, 0), createCirclePointer(9, 5));
        expect(editor.tool.measure).toMatchObject({ corner: { column: 5, row: 5 }, end: { column: 8, row: 5 } });

        // A click around the circle removes the measure.
        drag(createCirclePointer(0, 0));
        expect(editor.tool.measure).toBeUndefined();
    });

    it('should remove the measure when the size of the pattern changes, or with another tool', () => {
        editor.selectTool('ruler');
        drag(createPointer(2, 1), createPointer(5, 4));
        project.changeSettings({ resolution: 50 });
        expect(editor.tool.measure).toBeUndefined();

        project.changeSettings({ resolution: 100 });
        editor.selectTool('move');
        editor.selectTool('ruler');
        expect(editor.tool.measure).toBeUndefined();
    });

    it('should only highlight a color for the tools that use it', () => {
        project.pencil.pickColor('#FF0000');
        const colors = editor.tools.map(({ name }) => {
            editor.selectTool(name);
            return [name, editor.activeColor];
        });
        expect(Object.fromEntries(colors)).toEqual({
            draw: '#FF0000',
            erase: undefined,
            fill: '#FF0000',
            move: undefined,
            pick: '#FF0000',
            ruler: undefined,
            select: undefined,
        });
    });
});
