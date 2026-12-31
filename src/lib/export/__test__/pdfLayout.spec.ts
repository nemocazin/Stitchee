import { describe, expect, it } from 'vitest';
import { getGridLayout, splitLegend } from '../pdfLayout';
import { isInsideShape } from '$lib/pattern/pattern';

describe('getGridLayout', () => {
    it('should enlarge a pattern that fits on a page', () => {
        const layout = getGridLayout({ columns: 50, rows: 50, shape: 'square' });
        expect(layout.pages).toEqual([{ bottom: 50, left: 0, right: 50, top: 0 }]);
        expect(layout.cellSize).toBeCloseTo(3.6);
        expect(getGridLayout({ columns: 5, rows: 5, shape: 'square' }).cellSize).toBe(5);
        expect(getGridLayout({ columns: 60, rows: 80, shape: 'square' })).toMatchObject({
            cellSize: 3,
            pageColumns: 1,
            pageRows: 1,
        });
    });

    it('should divide a large pattern into pages, row by row', () => {
        const layout = getGridLayout({ columns: 120, rows: 81, shape: 'square' });
        expect(layout).toMatchObject({ cellSize: 3, pageColumns: 2, pageRows: 2 });
        expect(layout.pages).toEqual([
            { bottom: 80, left: 0, right: 60, top: 0 },
            { bottom: 80, left: 60, right: 120, top: 0 },
            { bottom: 81, left: 0, right: 60, top: 80 },
            { bottom: 81, left: 60, right: 120, top: 80 },
        ]);
    });

    it('should only skip the pages that are entirely outside of a circle', () => {
        for (const size of [61, 90, 300, 421, 1000]) {
            const { pages } = getGridLayout({ columns: size, rows: size, shape: 'circle' });
            const expectedPages = getGridLayout({ columns: size, rows: size, shape: 'square' }).pages.filter(page => {
                for (let row = page.top; row < page.bottom; row += 1) {
                    for (let column = page.left; column < page.right; column += 1) {
                        if (isInsideShape('circle', column, row, size)) {
                            return true;
                        }
                    }
                }
                return false;
            });
            expect(pages).toEqual(expectedPages);
        }
        expect(getGridLayout({ columns: 1000, rows: 1000, shape: 'circle' }).pages.length).toBeLessThan(221);
    });
});

describe('splitLegend', () => {
    it('should always have a first page, and never lose a color', () => {
        expect(splitLegend([])).toEqual([[]]);
        const items = Array.from({ length: 200 }, (_, index) => index);
        const pages = splitLegend(items);
        expect(pages.map(page => page.length)).toEqual([36, 96, 68]);
        expect(pages.flat()).toEqual(items);
    });
});
