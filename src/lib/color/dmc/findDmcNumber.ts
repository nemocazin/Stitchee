import { getSquaredDistance, parseHex, toOklab } from '../color';
import { DMC_COLORS } from './dmcColors';

/** The DMC threads, whose colors are ready to be compared. */
const THREADS = DMC_COLORS.map(([number, hex]) => ({ color: toOklab(parseHex(hex) ?? 0), number }));

/**
 * Finds the DMC thread that looks the most like a color.
 * @details Two similar colors can have the same thread.
 * @param hex The color, as #RRGGBB.
 * @returns The number of the thread. A few threads have a name instead, such as `Ecru`.
 */
export function findDmcNumber(hex: string): string {
    const color = toOklab(parseHex(hex) ?? 0);
    let closestNumber = '';
    let closestDistance = Infinity;
    for (const thread of THREADS) {
        const distance = getSquaredDistance(color, thread.color);
        if (distance < closestDistance) {
            closestDistance = distance;
            closestNumber = thread.number;
        }
    }
    return closestNumber;
}
