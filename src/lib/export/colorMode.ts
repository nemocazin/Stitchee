/** How a PDF is printed. */
export type ColorMode = 'blackAndWhite' | 'color';

/**
 * The colors of the marks that are not a part of the pattern.
 * @property accent The color of the lines and the triangles that must be noticed.
 * @property map The color of the current page in the map of the grid.
 */
type MarkColors = {
    accent: string;
    map: string;
};

export const MARK_COLORS: Record<ColorMode, MarkColors> = {
    blackAndWhite: { accent: '#000000', map: '#B0B0B0' },
    color: { accent: '#D6336C', map: '#E3A5B3' },
};

/**
 * Chooses the color behind a symbol.
 * @param colorMode How the PDF is printed.
 * @param hex The color of the stitch, as #RRGGBB.
 * @returns The same color, or white in black and white: only the symbol represents the color.
 */
export function getBackgroundColor(colorMode: ColorMode, hex: string): string {
    if (colorMode === 'color') {
        return hex;
    }
    return '#FFFFFF';
}

/**
 * Chooses the color of the line of a stitch that is not a cross.
 * @param colorMode How the PDF is printed.
 * @param hex The color of the stitch, as #RRGGBB.
 * @returns The same color, or black in black and white.
 */
export function getThreadColor(colorMode: ColorMode, hex: string): string {
    if (colorMode === 'color') {
        return hex;
    }
    return '#000000';
}
