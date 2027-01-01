import { beforeEach, describe, expect, it } from 'vitest';
import { StitchClipboard } from '../stitchClipboard';
import { StitchMover } from '../stitchMover.svelte';
import { StitchSelection } from '../stitchSelection.svelte';
import { EMPTY_CELL, getStitchCode, type Pattern } from '$lib/pattern/pattern';
import { EditHistory } from '$lib/project/editHistory.svelte';

const CROSS = getStitchCode('cross');

/** Three empty rows of four cells, with a red cross in the first two cells. */
const PATTERN: Pattern = {
    colorIndexes: new Uint16Array(12),
    columns: 4,
    palette: [{ count: 2, hex: '#FF0000' }],
    rows: 3,
    shape: 'square',
    stitchCodes: new Uint8Array(12).fill(CROSS, 0, 2),
};

describe('StitchMover', () => {
    let history: EditHistory;
    let mover: StitchMover;
    let selection: StitchSelection;

    /**
     * Lists the cells that contain a stitch.
     * @returns The positions of the cells.
     */
    function getStitches(): number[] {
        const stitchCodes = Array.from(history.pattern?.stitchCodes ?? []);
        return stitchCodes.flatMap((stitchCode, cell) => {
            if (stitchCode === EMPTY_CELL) {
                return [];
            }
            return [cell];
        });
    }

    beforeEach(() => {
        history = new EditHistory();
        history.reset(PATTERN);
        selection = new StitchSelection(() => history.pattern);
        selection.selectCells([0, 1]);
        mover = new StitchMover(history, selection);
    });

    it('should always move the stitches from their first place', () => {
        mover.start();
        expect(mover.isMoving).toBe(false);
        mover.moveTo({ columns: 1, rows: 0 });
        mover.moveTo({ columns: 1, rows: 1 });
        expect(mover.isMoving).toBe(true);
        expect(getStitches()).toEqual([5, 6]);
        expect(selection.cells).toEqual([5, 6]);
        mover.end();
        expect(mover.isMoving).toBe(false);

        // Without a move in progress, nothing happens.
        mover.moveTo({ columns: 0, rows: 2 });
        expect(getStitches()).toEqual([5, 6]);
    });

    it('should leave nothing to undo when the stitches come back', () => {
        const { mask } = selection;
        const { position } = history;
        mover.start();
        mover.moveTo({ columns: 2, rows: 2 });
        mover.moveTo({ columns: 0, rows: 0 });
        expect(mover.isMoving).toBe(true);
        mover.end();
        expect(getStitches()).toEqual([0, 1]);
        expect(selection.mask).toBe(mask);
        expect(history.position).toBe(position);
    });

    it('should undo each move at once, along with the selection', () => {
        for (const rows of [1, 1]) {
            mover.start();
            mover.moveTo({ columns: 1, rows: 0 });
            mover.moveTo({ columns: 0, rows });
            mover.end();
        }
        expect(selection.cells).toEqual([8, 9]);
        history.undo();
        expect(selection.cells).toEqual([4, 5]);
        history.undo();
        expect(selection.cells).toEqual([0, 1]);
        expect(history.canUndo).toBe(false);
        history.redo();
        expect(selection.cells).toEqual([4, 5]);
    });

    it('should keep what the user has selected since the move', () => {
        mover.start();
        mover.moveTo({ columns: 0, rows: 1 });
        mover.end();
        selection.clear();
        history.undo();
        expect(selection.mask).toBeUndefined();
        history.redo();
        expect(selection.mask).toBeUndefined();
    });

    it('should stop when an edit is undone during the move', () => {
        mover.start();
        mover.moveTo({ columns: 0, rows: 1 });
        history.undo();
        mover.moveTo({ columns: 0, rows: 2 });
        mover.cancel();
        expect(getStitches()).toEqual([0, 1]);
        expect(selection.cells).toEqual([0, 1]);
    });

    it('should go back to the previous selection when a paste is undone', () => {
        const clipboard = new StitchClipboard(history, selection);
        clipboard.copy();
        clipboard.paste(1);
        expect(getStitches()).toEqual([0, 1, 2]);
        expect(selection.cells).toEqual([1, 2]);
        history.undo();
        expect(selection.cells).toEqual([0, 1]);
        history.redo();
        expect(selection.cells).toEqual([1, 2]);
    });
});
