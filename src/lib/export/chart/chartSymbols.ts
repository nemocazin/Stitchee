/** The position of a corner of a shape, from its center. The shape fits in a square that goes from -1 to 1. */
export type ShapePoint = [x: number, y: number];

/** A symbol that represents a color in the grid: either a shape or a text. */
export type ChartSymbol =
    | {
          isFilled: boolean;
          points: ShapePoint[];
      }
    | {
          text: string;
      };

/**
 * Creates a shape whose corners are around a circle.
 * @param cornerCount The number of corners.
 * @param innerRadius The distance of every second corner from the center. At 1, the shape is a regular polygon.
 * @returns The corners of the shape, the first one being at the top.
 */
function createRoundShape(cornerCount: number, innerRadius = 1): ShapePoint[] {
    return Array.from({ length: cornerCount }, (_, index): ShapePoint => {
        const angle = (index / cornerCount) * Math.PI * 2;
        let radius = 1;
        if (index % 2 === 1) {
            radius = innerRadius;
        }
        return [Math.sin(angle) * radius, -Math.cos(angle) * radius];
    });
}

/** Shapes that can be told apart in a small cell, either filled or outlined. */
const SHAPES: ShapePoint[][] = [
    // Circle, square and diamond.
    createRoundShape(16),
    [
        [-0.85, -0.85],
        [0.85, -0.85],
        [0.85, 0.85],
        [-0.85, 0.85],
    ],
    createRoundShape(4),

    // Triangles that point up, down, left and right.
    [
        [0, -0.9],
        [1, 0.8],
        [-1, 0.8],
    ],
    [
        [0, 0.9],
        [1, -0.8],
        [-1, -0.8],
    ],
    [
        [-0.9, 0],
        [0.8, -1],
        [0.8, 1],
    ],
    [
        [0.9, 0],
        [-0.8, -1],
        [-0.8, 1],
    ],

    // Star, plus sign, heart and hourglass.
    createRoundShape(10, 0.42),
    [
        [-0.35, -1],
        [0.35, -1],
        [0.35, -0.35],
        [1, -0.35],
        [1, 0.35],
        [0.35, 0.35],
        [0.35, 1],
        [-0.35, 1],
        [-0.35, 0.35],
        [-1, 0.35],
        [-1, -0.35],
        [-0.35, -0.35],
    ],
    [
        [0, -0.45],
        [0.3, -0.85],
        [0.7, -0.85],
        [1, -0.5],
        [0.95, -0.05],
        [0, 0.95],
        [-0.95, -0.05],
        [-1, -0.5],
        [-0.7, -0.85],
        [-0.3, -0.85],
    ],
    [
        [-0.85, -0.95],
        [0.85, -0.95],
        [0.15, 0],
        [0.85, 0.95],
        [-0.85, 0.95],
        [-0.15, 0],
    ],
];

/** Letters and digits that do not look like each other, nor like a shape. */
const CHARACTERS = Array.from('ABCDEFGHJKLMNPRSTUVWXYZ2345679');

/** Size of the dot, compared to the one of the other symbols. */
const DOT_SIZE = 0.35;

/** A small dot. */
const DOT = createRoundShape(12).map(([x, y]): ShapePoint => [x * DOT_SIZE, y * DOT_SIZE]);

/**
 * All the simple symbols, from the easiest to read.
 * @details The most used color is often the background, so it has a light symbol that does not darken the whole page.
 */
const SYMBOLS: ChartSymbol[] = [
    { isFilled: true, points: DOT },
    ...SHAPES.map(points => ({ isFilled: true, points })),
    ...CHARACTERS.map(text => ({ text })),
    ...SHAPES.map(points => ({ isFilled: false, points })),
];

/**
 * Gives the symbol of a color.
 * @param index The position of the color in the legend.
 * @returns The symbol, which is different for each position.
 */
export function getChartSymbol(index: number): ChartSymbol {
    const symbol = SYMBOLS[index];
    if (symbol) {
        return symbol;
    }

    // There are more colors than simple symbols: use a letter and a number.
    const position = index - SYMBOLS.length;
    const character = CHARACTERS[position % CHARACTERS.length] ?? '';
    return { text: `${character}${Math.floor(position / CHARACTERS.length) + 1}` };
}
