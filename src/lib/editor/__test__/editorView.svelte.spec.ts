import { beforeEach, describe, expect, it } from 'vitest';
import { EditorView } from '../editorView.svelte';

describe('EditorView', () => {
    let view: EditorView;

    beforeEach(() => {
        // Without its margins, the view is 800 × 400 pixels: 10 pixels per stitch fit in its height.
        view = new EditorView(() => ({ columns: 50, rows: 40 }));
        view.width = 880;
        view.height = 512;
    });

    it('should fit the whole pattern in the view', () => {
        expect(view.cell).toBe(10);
        expect(view.offset).toEqual({ x: 0, y: 0 });

        view.changeZoom(1);
        view.pan(30, 20);
        view.fit();
        expect(view.cell).toBe(10);
        expect(view.offset).toEqual({ x: 0, y: 0 });
    });

    it('should keep the point under the pointer at the same place when zooming', () => {
        const point = { x: 540, y: 220 };
        view.pan(20, 10);

        // Position of the point in the pattern, in stitches.
        const getStitch = () => [(point.x - view.origin.x) / view.cell, (point.y - view.origin.y) / view.cell];
        const [x = 0, y = 0] = getStitch();

        view.changeZoom(1, point);
        expect(view.cell).toBe(12.5);
        expect(getStitch()).toEqual([expect.closeTo(x), expect.closeTo(y)]);
    });

    it('should find the cell at a position', () => {
        // The pattern is 500 × 400 pixels. There is more space above it, for the options of the tools.
        expect(view.origin).toEqual({ x: 190, y: 72 });
        expect(view.getCellAt(190, 72)).toBe(0);
        expect(view.getCellAt(215, 91)).toBe(52);
        expect(view.getCellAt(689, 471)).toBe(1999);
        expect(view.getCellAt(189, 72)).toBeUndefined();
        expect(view.getCellAt(190, 472)).toBeUndefined();
    });

    it('should find the closest cell from outside of the pattern', () => {
        expect(view.getClosestCell(215, 91)).toBe(52);
        expect(view.getClosestCell(0, 0)).toBe(0);
        expect(view.getClosestCell(880, 77)).toBe(49);
        expect(view.getClosestCell(880, 512)).toBe(1999);
    });

    it('should limit the zoom', () => {
        for (let step = 0; step < 30; step += 1) {
            view.changeZoom(1);
        }
        expect(view).toMatchObject({ canZoomIn: false, canZoomOut: true, zoom: 8 });

        for (let step = 0; step < 30; step += 1) {
            view.changeZoom(-1);
        }
        expect(view).toMatchObject({ canZoomIn: true, canZoomOut: false, zoom: 0.25 });
    });

    it('should always keep a part of the pattern in the view', () => {
        view.pan(10_000, -10_000);

        // The pattern is 500 × 400 pixels, and 80 of them stay visible.
        expect(view.offset).toEqual({ x: 610, y: -392 });
        view.pan(-10_000, 10_000);
        expect(view.offset).toEqual({ x: -610, y: 360 });
    });
});
