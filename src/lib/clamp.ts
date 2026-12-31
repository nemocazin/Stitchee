/**
 * Keeps a value between two limits.
 * @param value The value to limit.
 * @param min The lowest value allowed. It is used if the limits are reversed.
 * @param max The highest value allowed.
 * @returns The limited value.
 */
export function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}
