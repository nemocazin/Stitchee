import { describe, expect, it } from 'vitest';
import { getRulerLayout } from '../rulerLayout';

/** A pattern with cells of 10 pixels, whose top left corner is at 100 pixels from the ones of the view. */
const VIEW = { cell: 10, height: 600, origin: { x: 100, y: 100 }, width: 800 };

describe('getRulerLayout', () => {
    it('should join the cells with a horizontal part, then a vertical one', () => {
        const layout = getRulerLayout({ end: { column: 7, row: 5 }, start: { column: 2, row: 1 } }, VIEW);

        // The corner is only in the first part, so that it is not highlighted twice.
        expect(layout.path).toEqual([
            { height: 10, width: 60, x: 120, y: 110 },
            { height: 40, width: 10, x: 170, y: 120 },
        ]);
        expect(layout.ends).toEqual([
            { height: 10, width: 10, x: 120, y: 110 },
            { height: 10, width: 10, x: 170, y: 150 },
        ]);
    });

    it('should count the cells without the first one, outside of the corner', () => {
        const layout = getRulerLayout({ end: { column: 7, row: 5 }, start: { column: 2, row: 1 } }, VIEW);

        expect(layout.columnLabel).toEqual({ center: { x: 150, y: 90 }, count: 5 });
        expect(layout.rowLabel).toEqual({ center: { x: 200, y: 140 }, count: 4 });
    });

    it('should place everything on the other side in the opposite direction', () => {
        const layout = getRulerLayout({ end: { column: 2, row: 1 }, start: { column: 7, row: 5 } }, VIEW);

        expect(layout.path).toEqual([
            { height: 10, width: 60, x: 120, y: 150 },
            { height: 40, width: 10, x: 120, y: 110 },
        ]);
        expect(layout.columnLabel).toEqual({ center: { x: 150, y: 180 }, count: 5 });
        expect(layout.rowLabel).toEqual({ center: { x: 100, y: 130 }, count: 4 });
    });

    it('should only count what is different', () => {
        const start = { column: 2, row: 1 };
        const sameCell = getRulerLayout({ end: start, start }, VIEW);
        expect(sameCell).toMatchObject({ columnLabel: undefined, rowLabel: undefined });
        expect(sameCell.path).toHaveLength(1);

        const sameRow = getRulerLayout({ end: { column: 4, row: 1 }, start }, VIEW);
        expect(sameRow).toMatchObject({ columnLabel: { count: 2 }, rowLabel: undefined });
        expect(sameRow.path).toHaveLength(1);

        const sameColumn = getRulerLayout({ end: { column: 2, row: 4 }, start }, VIEW);
        expect(sameColumn).toMatchObject({ columnLabel: undefined, rowLabel: { count: 3 } });
    });

    it('should keep the path visible when the cells are tiny', () => {
        const view = { ...VIEW, cell: 0.5 };
        const { path } = getRulerLayout({ end: { column: 100, row: 80 }, start: { column: 0, row: 0 } }, view);

        // The path is still centered on its cells.
        expect(path[0]).toEqual({ height: 4, width: 50.5, x: 100, y: 98.25 });
        expect(path[1]).toEqual({ height: 40, width: 4, x: 148.25, y: 100.5 });
    });

    it('should keep the labels in the view, in the middle of the visible part', () => {
        const view = { ...VIEW, origin: { x: -1000, y: -1000 } };
        const measure = { end: { column: 140, row: 130 }, start: { column: 0, row: 0 } };
        const { columnLabel, rowLabel } = getRulerLayout(measure, view);

        // The horizontal part is above the view, and the vertical one goes from its top to 310 pixels.
        expect(columnLabel?.center).toEqual({ x: (28 + 410) / 2, y: 28 });
        expect(rowLabel?.center).toEqual({ x: 430, y: (28 + 310) / 2 });
    });
});
