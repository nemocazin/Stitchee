import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { FABRIC_COLOR } from '$lib/pattern/drawing/fabricColors';

const FABRIC_SHADE_COLOR = 'rgb(120 95 85 / 0.16)';
const HOLE_COLOR = 'rgb(110 80 75 / 0.55)';

/** Size of the textures, in pixels. */
const SIZE = 128;

/** Number of threads of the fabric in a cell, in each direction. */
const FABRIC_THREADS = 4;

/** Number of strands that can be seen around a thread, and number of turns they make between its two ends. */
const STRANDS = 6;
const TURNS = 3;

/**
 * Creates a texture that can be repeated.
 * @param draw Draws the texture on a canvas whose sides are `SIZE` pixels long.
 * @returns The texture.
 */
function createTexture(draw: (context: OffscreenCanvasRenderingContext2D) => void): Texture {
    const canvas = new OffscreenCanvas(SIZE, SIZE);
    const context = canvas.getContext('2d');
    if (context) {
        draw(context);
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    return texture;
}

/**
 * Creates the texture of a cell of Aida fabric: a small woven square, with a hole at each corner.
 * @returns The texture, which is repeated on each cell.
 */
export function createFabricTexture(): Texture {
    return createTexture(context => {
        context.fillStyle = FABRIC_COLOR;
        context.fillRect(0, 0, SIZE, SIZE);

        // Weave: the threads go over and under each other.
        const step = SIZE / FABRIC_THREADS;
        context.fillStyle = FABRIC_SHADE_COLOR;
        for (let row = 0; row < FABRIC_THREADS; row += 1) {
            for (let column = 0; column < FABRIC_THREADS; column += 1) {
                const x = column * step;
                const y = row * step;
                if ((row + column) % 2 === 0) {
                    context.fillRect(x, y, step, step * 0.14);
                    context.fillRect(x, y + step * 0.86, step, step * 0.14);
                } else {
                    context.fillRect(x, y, step * 0.14, step);
                    context.fillRect(x + step * 0.86, y, step * 0.14, step);
                }
            }
        }

        // Each hole is shared by four cells.
        context.fillStyle = HOLE_COLOR;
        for (const [x, y] of [
            [0, 0],
            [SIZE, 0],
            [0, SIZE],
            [SIZE, SIZE],
        ] as const) {
            context.beginPath();
            context.arc(x, y, SIZE * 0.1, 0, Math.PI * 2);
            context.fill();
        }
    });
}

/**
 * Creates the texture of a thread, whose strands are twisted.
 * @returns The texture, in gray. It is multiplied by the color of the thread.
 */
export function createThreadTexture(): Texture {
    return createTexture(context => {
        const image = context.createImageData(SIZE, SIZE);
        for (let pixel = 0; pixel < SIZE * SIZE; pixel += 1) {
            const along = (pixel % SIZE) / SIZE;
            const around = Math.floor(pixel / SIZE) / SIZE;
            const strand = Math.abs(Math.sin(Math.PI * (around * STRANDS + along * TURNS)));
            image.data.fill(255 * (0.72 + 0.28 * Math.sqrt(strand)), pixel * 4, pixel * 4 + 3);
            image.data[pixel * 4 + 3] = 255;
        }
        context.putImageData(image, 0, 0);
    });
}
