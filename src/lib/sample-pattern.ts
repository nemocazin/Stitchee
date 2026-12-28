import type { Pattern } from './pattern';

// Placeholder shown until patterns are generated from an imported image.

const SIZE = 50;
const FLOWER = { x: 24.5, y: 18 };

const palette = [
    { code: '3713', name: 'Very Light Salmon', hex: '#FFE2E2' },
    { code: '761', name: 'Light Salmon', hex: '#FFC9C9' },
    { code: '760', name: 'Salmon', hex: '#F5ADAD' },
    { code: '3712', name: 'Medium Salmon', hex: '#F18787' },
    { code: '3328', name: 'Dark Salmon', hex: '#E36D6D' },
    { code: '3822', name: 'Light Straw', hex: '#F6DC98' },
    { code: '3347', name: 'Medium Yellow Green', hex: '#71935C' },
    { code: '3346', name: 'Hunter Green', hex: '#406A3A' },
];

/**
 * Gives the color of a stitch of the sample flower.
 * @param x The column of the stitch.
 * @param y The row of the stitch.
 * @returns The palette index of the stitch, or null if there is no stitch.
 */
function getStitch(x: number, y: number): number | null {
    const dx = x - FLOWER.x;
    const dy = y - FLOWER.y;
    const distance = Math.hypot(dx, dy);
    const petal = Math.abs(Math.cos(2.5 * (Math.atan2(dy, dx) + Math.PI / 2)));
    const edge = 6 + 9 * Math.sqrt(petal);

    if (distance < 3.6) {
        return 5;
    }
    if (distance < edge) {
        // From dark at the center of the flower to light at the tip of the petals.
        const shade = 4 - Math.floor(((distance - 3.6) / (edge - 3.6)) * 5);
        return Math.max(0, shade);
    }
    if (Math.abs(dx) < 1 && y > FLOWER.y && y < 46) {
        return 7;
    }

    // Leaves: two mirrored ellipses, darker along the middle.
    const leafX = Math.abs(dx) - 7;
    const leafY = y - 38;
    const along = (leafX - leafY) / Math.SQRT2;
    const across = (leafX + leafY) / Math.SQRT2;
    if ((along / 7.5) ** 2 + (across / 3) ** 2 < 1) {
        return Math.abs(across) < 0.8 ? 7 : 6;
    }

    return null;
}

export const samplePattern: Pattern = {
    size: SIZE,
    palette,
    stitches: Array.from({ length: SIZE * SIZE }, (_, index) => getStitch(index % SIZE, Math.floor(index / SIZE))),
};
