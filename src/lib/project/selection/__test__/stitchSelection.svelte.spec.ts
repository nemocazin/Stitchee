import { beforeEach, describe, expect, it } from 'vitest';
import { StitchSelection } from '../stitchSelection.svelte';
import { EMPTY_CELL, getStitchCode, type Pattern } from '$lib/pattern/pattern';

const CROSS = getStitchCode('cross');

/** Three rows of four red crosses, with an empty cell at the end. */
const PATTERN: Pattern = {
    colorIndexes: new Uint16Array(12),
    columns: 4,
    palette: [{ count: 11, hex: '#FF0000' }],
    rows: 3,
    shape: 'square',
    stitchCodes: new Uint8Array(12).fill(CROSS).with(11, EMPTY_CELL),
};

describe('StitchSelection', () => {
    let selection: StitchSelection;

    beforeEach(() => {
        selection = new StitchSelection(() => PATTERN);
    });

    it('should only select stitches', () => {
        selection.select({ end: 5, isAdding: false, start: 5 });
        expect(selection.cells).toEqual([5]);
        selection.select({ end: 11, isAdding: false, start: 11 });
        expect(selection.cells).toEqual([]);
        selection.select({ end: 11, isAdding: false, start: 6 });
        expect(selection.cells).toEqual([6, 7, 10]);
    });

    it('should select a rectangle, whatever its first corner', () => {
        selection.select({ end: 6, isAdding: false, start: 1 });
        expect(selection.cells).toEqual([1, 2, 5, 6]);
        selection.select({ end: 5, isAdding: false, start: 2 });
        expect(selection.cells).toEqual([1, 2, 5, 6]);
        expect(selection.anchor).toBe(2);
    });

    it('should add cells to the selection, and remove a cell that is added again', () => {
        selection.select({ end: 0, isAdding: false, start: 0 });
        selection.select({ end: 6, isAdding: true, start: 5 });
        expect(selection.cells).toEqual([0, 5, 6]);
        selection.select({ end: 5, isAdding: true, start: 5 });
        expect(selection.cells).toEqual([0, 6]);
        selection.select({ end: 6, isAdding: false, start: 6 });
        expect(selection.cells).toEqual([6]);
    });

    it('should forget everything once cleared', () => {
        selection.select({ end: 6, isAdding: false, start: 1 });
        selection.clear();
        expect(selection).toMatchObject({ anchor: undefined, cells: [], mask: undefined });
    });
});
