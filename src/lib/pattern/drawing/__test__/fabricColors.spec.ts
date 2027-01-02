import { describe, expect, it } from 'vitest';
import { getFrameColor } from '../fabricColors';
import '../../../../styles/app.css';

/**
 * Reads the color of the selected tool in the styles of the app.
 * @param theme The theme of the app.
 * @returns The color, as #rrggbb.
 */
function readSelectedColor(theme: 'dark' | 'light'): string {
    const element = document.createElement('div');
    element.className = theme;
    element.style.color = 'var(--selected)';
    document.body.append(element);
    const { color } = getComputedStyle(element);
    element.remove();

    // Draw the color, to convert it to the format of the screen.
    const context = new OffscreenCanvas(1, 1).getContext('2d');
    if (!context) {
        return '';
    }
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const channels = [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    return `#${channels.map(channel => channel.toString(16).padStart(2, '0')).join('')}`;
}

describe('getFrameColor', () => {
    it.each(['dark', 'light'] as const)('should be the color of the selected tool in the %s theme', theme => {
        expect(getFrameColor(theme)).toBe(readSelectedColor(theme));
    });
});
