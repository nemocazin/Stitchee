/**
 * A color described by its hue, as in a color picker.
 * @property brightness The brightness, from 0 for black to 1.
 * @property hue The position on the color wheel, from 0 to 360.
 * @property saturation The intensity of the color, from 0 for gray to 1.
 */
export type HsvColor = {
    brightness: number;
    hue: number;
    saturation: number;
};

/**
 * Converts a color to HSV.
 * @param rgb The color, as 0xRRGGBB.
 * @returns The color, in HSV. The hue of a gray is 0.
 */
export function toHsv(rgb: number): HsvColor {
    const red = (rgb >> 16) / 255;
    const green = ((rgb >> 8) & 0xff) / 255;
    const blue = (rgb & 0xff) / 255;
    const brightness = Math.max(red, green, blue);
    const range = brightness - Math.min(red, green, blue);
    if (range === 0) {
        return { brightness, hue: 0, saturation: 0 };
    }

    // Each main color is a third of the wheel away from the others.
    let hue = 240 + ((red - green) / range) * 60;
    if (brightness === red) {
        hue = ((green - blue) / range) * 60;
    } else if (brightness === green) {
        hue = 120 + ((blue - red) / range) * 60;
    }
    return { brightness, hue: (hue + 360) % 360, saturation: range / brightness };
}

/**
 * Converts an HSV color to RGB.
 * @param color The color to convert.
 * @returns The color, as 0xRRGGBB.
 */
export function fromHsv({ brightness, hue, saturation }: HsvColor): number {
    /**
     * Computes a channel of the color.
     * @param offset The position of the channel: 5 for red, 3 for green, or 1 for blue.
     * @returns The value of the channel, from 0 to 255.
     */
    function getChannel(offset: number): number {
        const position = (offset + hue / 60) % 6;
        const intensity = Math.max(0, Math.min(position, 4 - position, 1));
        return Math.round(brightness * (1 - saturation * intensity) * 255);
    }

    return (getChannel(5) << 16) | (getChannel(3) << 8) | getChannel(1);
}
