import type { PatternColor } from '../pattern';

/**
 * A color, with all its positions in the palette.
 * @property count The number of stitches of this color.
 * @property hex The color, as #RRGGBB.
 * @property index The first position of the color in the palette.
 * @property indexes All the positions of the color in the palette.
 */
export type ColorGroup = {
    count: number;
    hex: string;
    index: number;
    indexes: number[];
};

/**
 * Groups the positions of a palette that have the same color.
 * @param palette The colors of the pattern.
 * @param editedIndexes The positions of the color being edited. They stay apart from the other ones,
 * because this color can be the same as another one for a moment.
 * @returns The colors used by at least one stitch, in the order of the palette.
 */
export function groupColors(palette: PatternColor[], editedIndexes: number[] = []): ColorGroup[] {
    const groups = new Map<string, ColorGroup>();
    for (const [index, { count, hex }] of palette.entries()) {
        let key = hex;
        if (editedIndexes.includes(index)) {
            key = 'edited';
        }

        const group = groups.get(key);
        if (group) {
            group.count += count;
            group.indexes.push(index);
        } else {
            groups.set(key, { count, hex, index, indexes: [index] });
        }
    }

    // A color without stitches stays in the palette, because it can be used again after an undo.
    return [...groups.values()].filter(({ count }) => count > 0);
}
