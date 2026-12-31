import { getChartSymbol, type ChartSymbol } from './chartSymbols';
import { findDmcNumber } from '$lib/color/dmc/findDmcNumber';
import { groupColors } from '$lib/pattern/editing/groupColors';
import type { PatternColor } from '$lib/pattern/pattern';

/**
 * A color to stitch, as it is listed in the legend.
 * @property count The number of stitches of this color.
 * @property dmcNumber The number of the closest DMC thread.
 * @property hex The color, as #RRGGBB.
 * @property indexes All the positions of the color in the palette of the pattern.
 * @property symbol The symbol that represents the color in the grid.
 */
export type Thread = {
    count: number;
    dmcNumber: string;
    hex: string;
    indexes: number[];
    symbol: ChartSymbol;
};

/**
 * Lists the colors to stitch.
 * @param palette The palette of the pattern.
 * @returns The colors used by at least one stitch, from the most to the least used.
 */
export function listThreads(palette: PatternColor[]): Thread[] {
    return groupColors(palette)
        .sort((first, second) => second.count - first.count)
        .map(({ count, hex, indexes }, position) => ({
            count,
            dmcNumber: findDmcNumber(hex),
            hex,
            indexes,
            symbol: getChartSymbol(position),
        }));
}
