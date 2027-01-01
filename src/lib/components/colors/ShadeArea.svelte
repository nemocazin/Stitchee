<script lang="ts">
    import { clamp } from '$lib/shared/clamp';
    import { fromHsv, type HsvColor } from '$lib/color/hsv';
    import { toHex } from '$lib/color/color';
    import { m } from '$lib/generated/paraglide/messages.js';

    /** A saturation and a brightness, both from 0 to 1. */
    type Shade = Pick<HsvColor, 'brightness' | 'saturation'>;

    /**
     * @property color The current color. Its hue is the one of the whole area.
     * @property onChange Called with each new shade.
     */
    type Props = {
        color: HsvColor;
        onChange: (shade: Shade) => void;
    };

    const { color, onChange }: Props = $props();

    /** Change made by an arrow key. */
    const KEY_STEP = 0.01;

    // Direction of each arrow key.
    const keyDirections = new Map([
        ['ArrowDown', { brightness: -1, saturation: 0 }],
        ['ArrowLeft', { brightness: 0, saturation: -1 }],
        ['ArrowRight', { brightness: 0, saturation: 1 }],
        ['ArrowUp', { brightness: 1, saturation: 0 }],
    ]);

    let isDragging = $state(false);

    /**
     * Selects a shade, which is limited to the ones of the area.
     * @param saturation The saturation.
     * @param brightness The brightness.
     */
    function select(saturation: number, brightness: number): void {
        onChange({
            brightness: clamp(brightness, 0, 1),
            saturation: clamp(saturation, 0, 1),
        });
    }

    /**
     * Selects the shade under the pointer.
     * @param event The event of the pointer.
     */
    function selectPointedShade(event: PointerEvent & { currentTarget: HTMLElement }): void {
        const { height, left, top, width } = event.currentTarget.getBoundingClientRect();
        select((event.clientX - left) / width, 1 - (event.clientY - top) / height);
    }

    /**
     * Starts selecting shades.
     * @param event The event of the pressed pointer.
     */
    function handlePointerDown(event: PointerEvent & { currentTarget: HTMLElement }): void {
        if (event.button === 0) {
            // Keep receiving the events when the pointer leaves the area.
            event.currentTarget.setPointerCapture(event.pointerId);
            isDragging = true;
            selectPointedShade(event);
        }
    }

    /**
     * Selects shades while the pointer is pressed.
     * @param event The event of the moved pointer.
     */
    function handlePointerMove(event: PointerEvent & { currentTarget: HTMLElement }): void {
        if (isDragging) {
            selectPointedShade(event);
        }
    }

    /** Stops selecting shades. */
    function stopDragging(): void {
        isDragging = false;
    }

    /**
     * Selects a close shade with the arrow keys.
     * @param event The event of the pressed key.
     */
    function handleKeyDown(event: KeyboardEvent): void {
        const direction = keyDirections.get(event.key);
        if (direction) {
            event.preventDefault();
            select(
                color.saturation + direction.saturation * KEY_STEP,
                color.brightness + direction.brightness * KEY_STEP,
            );
        }
    }
</script>

<!-- Saturation from left to right, and brightness from bottom to top -->
<div
    class="relative h-40 cursor-crosshair touch-none rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    style:background-color="hsl({color.hue} 100% 50%)"
    style:background-image="linear-gradient(to top, black, transparent), linear-gradient(to right, white, transparent)"
    role="slider"
    tabindex="0"
    aria-label={m.color_shade()}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(color.saturation * 100)}
    aria-valuetext={m.color_shade_value({
        brightness: Math.round(color.brightness * 100),
        saturation: Math.round(color.saturation * 100),
    })}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={stopDragging}
    onpointercancel={stopDragging}
    onkeydown={handleKeyDown}
>
    <span
        class="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35)]"
        style:background-color={toHex(fromHsv(color))}
        style:left="{color.saturation * 100}%"
        style:top="{(1 - color.brightness) * 100}%"
    ></span>
</div>
