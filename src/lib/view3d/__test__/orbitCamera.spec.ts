import { describe, expect, it } from 'vitest';
import { OrbitCamera } from '../orbitCamera';

describe('OrbitCamera', () => {
    it('should stop turning when the whole pattern is shown again', () => {
        const canvas = document.createElement('canvas');
        canvas.style.cssText = 'width: 400px; height: 400px';
        document.body.append(canvas);

        // The pointer is not a real one, so it cannot be captured.
        canvas.setPointerCapture = () => undefined;
        canvas.releasePointerCapture = () => undefined;

        const orbit = new OrbitCamera(canvas, () => undefined);
        orbit.fit({ columns: 50, rows: 50 }, 2);
        orbit.update();
        const start = orbit.camera.position.toArray();

        // Turn around the pattern, then release the pointer.
        const pointer = { bubbles: true, clientY: 100, pointerId: 1, pointerType: 'mouse' };
        canvas.dispatchEvent(new PointerEvent('pointerdown', { ...pointer, clientX: 100 }));
        canvas.dispatchEvent(new PointerEvent('pointermove', { ...pointer, clientX: 180 }));
        canvas.dispatchEvent(new PointerEvent('pointerup', { ...pointer, clientX: 180 }));
        orbit.update();
        expect(orbit.camera.position.toArray()).not.toEqual(start);

        orbit.fit({ columns: 50, rows: 50 }, 2);
        orbit.update();
        orbit.camera.position.toArray().forEach((value, axis) => {
            expect(value).toBeCloseTo(start[axis] ?? Number.NaN);
        });

        orbit.dispose();
        canvas.remove();
    });
});
