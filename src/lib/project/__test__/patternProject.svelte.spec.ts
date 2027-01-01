import { beforeEach, describe, expect, it } from 'vitest';
import { PatternProject } from '../patternProject.svelte';
import type { LoadedImage } from '$lib/image/loadImage';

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

describe('PatternProject', () => {
    let project: PatternProject;

    /**
     * Lists the colors of the pattern.
     * @returns The number of stitches of each color, by color.
     */
    function listColors(): Record<string, number> {
        return Object.fromEntries((project.pattern?.palette ?? []).map(({ count, hex }) => [hex, count]));
    }

    /**
     * Selects a single cell, as a click does.
     * @param cell The position of the cell.
     */
    function selectCell(cell: number): void {
        project.selection.select({ end: cell, isAdding: false, start: cell });
    }

    beforeEach(async () => {
        project = new PatternProject();
        project.startFromImage(await createImage(), 'flag.png');
    });

    it('should start with a blank pattern, which follows the settings', () => {
        const blankProject = new PatternProject();
        expect(blankProject.settings).toMatchObject({
            blankColumns: 50,
            blankRows: 50,
            image: undefined,
            maxColors: 20,
        });
        expect(blankProject.pattern).toMatchObject({ columns: 50, palette: [], rows: 50 });

        blankProject.changeSettings({ blankColumns: 40, blankRows: 40, shape: 'circle' });
        expect(blankProject.pattern).toMatchObject({ columns: 40, rows: 40, shape: 'circle' });
    });

    it('should only discard a drawing for the settings that change it', async () => {
        const blankProject = new PatternProject();
        blankProject.draw([0], Symbol('test'));

        blankProject.changeSettings({ maxColors: 5 });
        expect(blankProject).toMatchObject({ pendingChange: undefined, settings: { maxColors: 5 } });
        expect(blankProject.pattern?.palette).toEqual([{ count: 1, hex: '#000000' }]);

        blankProject.changeSettings({ blankColumns: 40 });
        expect(blankProject.pendingChange).toEqual({ blankColumns: 40 });
        blankProject.cancelChange();

        // The number of colors is used by the next import.
        blankProject.startFromImage(await createImage(), 'flag.png');
        expect(blankProject).toMatchObject({ pattern: { columns: 20 }, settings: { maxColors: 5, resolution: 100 } });
    });

    it('should copy, cut and paste the selected stitches', () => {
        project.clipboard.copy();
        expect(project.clipboard.isEmpty).toBe(true);

        // Two red stitches and a blue one, pasted on blue stitches only.
        project.selection.select({ end: 10, isAdding: false, start: 8 });
        project.cutSelection();
        expect(listColors()).toEqual({ '#0000FF': 99, '#FF0000': 98 });
        expect(project.selection.cells).toEqual([]);

        // They stay in the pattern, even if the pointer is in a corner.
        project.clipboard.paste(199);
        expect(project.selection.cells).toEqual([197, 198, 199]);
        expect(listColors()).toEqual({ '#0000FF': 97, '#FF0000': 100 });

        // Each paste is undone alone.
        project.history.undo();
        expect(listColors()).toEqual({ '#0000FF': 99, '#FF0000': 98 });
        project.history.undo();
        expect(listColors()).toEqual({ '#0000FF': 100, '#FF0000': 100 });
    });

    it('should paste the stitches in another pattern', async () => {
        project.selection.select({ end: 1, isAdding: false, start: 0 });
        project.clipboard.copy();
        project.startFromImage(await createImage(), 'flag.png');
        project.clipboard.paste(199);
        expect(project.selection.cells).toEqual([198, 199]);
        expect(listColors()).toEqual({ '#0000FF': 98, '#FF0000': 102 });
    });

    it('should undo and redo the edits', () => {
        selectCell(0);
        project.changeSelectedColor('#00FF00');
        project.eraseSelection();
        expect(listColors()).toEqual({ '#0000FF': 100, '#00FF00': 0, '#FF0000': 99 });

        project.history.undo();
        expect(listColors()).toEqual({ '#0000FF': 100, '#00FF00': 1, '#FF0000': 99 });
        project.history.undo();
        expect(listColors()).toEqual({ '#0000FF': 100, '#FF0000': 100 });
        expect(project.history).toMatchObject({ canRedo: true, canUndo: false });

        project.history.redo();
        expect(listColors()).toMatchObject({ '#00FF00': 1 });

        // A new edit replaces the ones that were undone.
        project.changePaletteColor(0, '#FFFFFF');
        expect(project.history.canRedo).toBe(false);
    });

    it('should undo all the colors tried in a picker at once', () => {
        const group = Symbol('test');
        selectCell(0);
        for (const hex of ['#111111', '#222222', '#333333']) {
            project.changeSelectedColor(hex, group);
        }

        // The colors that were not kept are not in the palette.
        expect(listColors()).toEqual({ '#0000FF': 100, '#333333': 1, '#FF0000': 99 });
        project.history.undo();
        expect(listColors()).toEqual({ '#0000FF': 100, '#FF0000': 100 });
    });

    it('should erase a stroke, and undo it at once', () => {
        const group = Symbol('test');
        project.erase([0], group);
        project.erase([0, 1, 10], group);
        expect(listColors()).toEqual({ '#0000FF': 99, '#FF0000': 98 });
        expect(Array.from(project.pattern?.stitchCodes.slice(0, 3) ?? [])).toEqual([0, 0, 1]);

        project.history.undo();
        expect(listColors()).toEqual({ '#0000FF': 100, '#FF0000': 100 });
    });

    it('should draw with the picked color', () => {
        project.pickColor(0);
        expect(project.pencil.color).toBe('#FF0000');
        project.pickColor(10);
        expect(project.pencil.color).toBe('#0000FF');
        project.draw([0, 1], Symbol('test'));
        expect(listColors()).toEqual({ '#0000FF': 102, '#FF0000': 98 });

        // An empty cell has no color to pick.
        project.erase([5], Symbol('test'));
        project.pickColor(5);
        expect(project.pencil.color).toBe('#0000FF');
    });

    it('should keep the pencil on a color that is changed', () => {
        project.pickColor(10);
        const index = project.pattern?.palette.findIndex(({ hex }) => hex === '#0000FF') ?? 0;
        project.changePaletteColor(index, '#00FF00');

        expect(project.pencil.color).toBe('#00FF00');
    });

    it('should keep the pencil on its color when another one is the same for a moment', () => {
        const group = Symbol('test');
        const index = project.pattern?.palette.findIndex(({ hex }) => hex === '#FF0000') ?? 0;
        project.pickColor(10);
        project.changePaletteColor(index, '#0000FF', group);
        project.changePaletteColor(index, '#00FF00', group);
        expect(project.pencil.color).toBe('#0000FF');

        // The pencil follows its own color through all the changes of a picker.
        project.pickColor(0);
        const otherGroup = Symbol('test');
        project.changePaletteColor(index, '#0000FF', otherGroup);
        project.changePaletteColor(index, '#FFFF00', otherGroup);
        expect(project.pencil.color).toBe('#FFFF00');
    });

    it('should use the most used color by default, once the same colors are grouped', () => {
        // 70 red stitches, 30 green ones, and 99 blue ones.
        project.selection.select({ end: 49, isAdding: false, start: 0 });
        project.changeSelectedColor('#00FF00');
        project.erase([10], Symbol('test'));
        expect(project.pencil.color).toBe('#0000FF');

        const index = project.pattern?.palette.findIndex(({ hex }) => hex === '#FF0000') ?? 0;
        project.changePaletteColor(index, '#00FF00');
        expect(project.pencil.color).toBe('#00FF00');
    });

    it('should edit all the selected stitches, and undo it at once', () => {
        project.selection.select({ end: 10, isAdding: false, start: 9 });
        project.changeSelectedColor('#00FF00');
        expect(listColors()).toEqual({ '#0000FF': 99, '#00FF00': 2, '#FF0000': 99 });
        project.eraseSelection();
        expect(project.selection.cells).toEqual([]);

        project.history.undo();
        project.history.undo();
        expect(listColors()).toEqual({ '#0000FF': 100, '#FF0000': 100 });
    });

    it('should wait for a confirmation before discarding edited stitches', () => {
        selectCell(0);
        project.changeSelectedStitches('top');

        project.changeSettings({ resolution: 50 });
        expect(project.settings.resolution).toBe(100);
        project.cancelChange();
        expect(project).toMatchObject({ pendingChange: undefined, pattern: { columns: 20 } });

        project.changeSettings({ resolution: 50 });
        project.confirmChange();
        expect(project).toMatchObject({ pendingChange: undefined, pattern: { columns: 10 } });
        expect(project.history.canUndo).toBe(false);
    });

    it('should keep the edited stitches when a setting gets the same value', () => {
        selectCell(0);
        project.eraseSelection();
        project.changeSettings({ resolution: 100, shape: 'square' });
        expect(project.pendingChange).toBeUndefined();
        expect(listColors()).toEqual({ '#0000FF': 100, '#FF0000': 99 });
    });

    it('should not ask for a confirmation once the stitches are restored', () => {
        selectCell(0);
        project.eraseSelection();
        project.history.undo();

        project.changeSettings({ resolution: 50 });
        expect(project.settings.resolution).toBe(50);
    });

    it('should keep the colors of the palette with new settings, but not with a new image', async () => {
        const index = project.pattern?.palette.findIndex(({ hex }) => hex === '#FF0000') ?? 0;
        project.changePaletteColor(index, '#00FF00');

        project.changeSettings({ resolution: 50 });
        project.changeSettings({ resolution: 100 });
        expect(listColors()).toEqual({ '#0000FF': 100, '#00FF00': 100 });

        project.startFromImage(await createImage(), 'flag.png');
        expect(listColors()).toEqual({ '#0000FF': 100, '#FF0000': 100 });
    });

    it('should know if some work would be lost with another image', async () => {
        expect(project.hasEdits()).toBe(false);
        project.changeSettings({ resolution: 50 });
        expect(project.hasEdits()).toBe(false);

        // A new color is kept with other settings, even if it cannot be undone anymore.
        project.changePaletteColor(0, '#00FF00');
        expect(project.hasEdits()).toBe(true);
        project.changeSettings({ resolution: 100 });
        expect(project.history.canUndo).toBe(false);
        expect(project.hasEdits()).toBe(true);

        project.startFromImage(await createImage(), 'flag.png');
        expect(project.hasEdits()).toBe(false);
    });
});
