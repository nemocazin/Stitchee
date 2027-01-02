<script lang="ts">
    import PipetteIcon from '@lucide/svelte/icons/pipette';
    import { untrack } from 'svelte';
    import ShadeArea from './ShadeArea.svelte';
    import { clamp } from '$lib/shared/clamp';
    import Hint from '$lib/components/shared/Hint.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import { parseHex, toHex } from '$lib/color/color';
    import { fromHsv, toHsv, type HsvColor } from '$lib/color/hsv';
    import { m } from '$lib/generated/paraglide/messages.js';

    /**
     * @property hex The current color, as #RRGGBB.
     * @property onChange Called with each new color, as #RRGGBB, and a symbol that stays the same until the picker is closed.
     * @property onCopyStart Called when the user wants to copy another color. Without it, the pipette is hidden.
     */
    type Props = {
        hex: string;
        onChange: (hex: string, group: symbol) => void;
        onCopyStart?: () => void;
    };

    type InputEvent = Event & { currentTarget: HTMLInputElement };

    const { hex, onChange, onCopyStart }: Props = $props();

    // All the colors tried in the picker are undone at once.
    const group = Symbol('color picker');

    // Position of each channel in a color written as 0xRRGGBB, in bits.
    const channels = $derived([
        { label: m.color_red(), shift: 16 },
        { label: m.color_green(), shift: 8 },
        { label: m.color_blue(), shift: 0 },
    ]);

    // The HSV color is kept here because it cannot be found again from the hex one: black and grays have no hue.
    let color = $state.raw(untrack(() => toHsv(parseHex(hex) ?? 0)));
    const rgb = $derived(fromHsv(color));

    // Follow the changes made elsewhere, for example by an undo.
    $effect.pre(() => {
        const newRgb = parseHex(hex);
        if (newRgb !== undefined && newRgb !== untrack(() => rgb)) {
            color = toHsv(newRgb);
        }
    });

    /**
     * Changes a part of the color.
     * @param change The values to change.
     */
    function changeColor(change: Partial<HsvColor>): void {
        color = { ...color, ...change };
        onChange(toHex(rgb), group);
    }

    /**
     * Replaces the whole color.
     * @param newRgb The new color, as 0xRRGGBB.
     */
    function setRgb(newRgb: number): void {
        const { brightness, hue, saturation } = toHsv(newRgb);
        if (saturation === 0) {
            changeColor({ brightness, saturation });
        } else {
            changeColor({ brightness, hue, saturation });
        }
    }

    /**
     * Changes the hue.
     * @param event The event of the slider.
     */
    function handleHueInput(event: InputEvent): void {
        changeColor({ hue: event.currentTarget.valueAsNumber });
    }

    /**
     * Reads the typed hex color. It is ignored until it is complete.
     * @param event The event of the text field.
     */
    function handleHexInput(event: InputEvent): void {
        const newRgb = parseHex(event.currentTarget.value);
        if (newRgb !== undefined) {
            setRgb(newRgb);
        }
    }

    /**
     * Reads the typed value of a channel. It is ignored if it is empty.
     * @param event The event of the number field.
     * @param shift The position of the channel, in bits.
     */
    function handleChannelInput(event: InputEvent, shift: number): void {
        const value = event.currentTarget.valueAsNumber;
        if (!Number.isNaN(value)) {
            const channel = clamp(Math.round(value), 0, 255);
            setRgb((rgb & ~(0xff << shift)) | (channel << shift));
        }
    }
</script>

<ShadeArea {color} onChange={changeColor} />

<!-- Hue -->
<input
    type="range"
    class="hue h-3 w-full cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    min={0}
    max={359}
    value={Math.round(color.hue)}
    aria-label={m.color_hue()}
    oninput={handleHueInput}
/>

<!-- Hex code. Invalid texts are replaced by the current color when leaving a field. -->
<div class="flex items-end gap-2">
    <label class="flex flex-1 flex-col gap-1 text-xs text-muted-foreground">
        {m.color_hex()}
        <Input
            class="text-foreground"
            maxlength={7}
            spellcheck={false}
            value={toHex(rgb)}
            oninput={handleHexInput}
            onblur={event => {
                event.currentTarget.value = toHex(rgb);
            }}
        />
    </label>
    {#if onCopyStart}
        <Hint label={m.color_pick()}>
            {#snippet children(props)}
                <Button {...props} variant="outline" size="icon" onclick={onCopyStart} aria-label={m.color_pick()}>
                    <PipetteIcon />
                </Button>
            {/snippet}
        </Hint>
    {/if}
</div>

<!-- Red, green and blue -->
<div class="grid grid-cols-3 gap-2">
    {#each channels as { label, shift } (shift)}
        <label class="flex flex-col gap-1 text-xs text-muted-foreground">
            {label}
            <Input
                class="text-foreground tabular-nums"
                type="number"
                min={0}
                max={255}
                value={(rgb >> shift) & 0xff}
                oninput={event => {
                    handleChannelInput(event, shift);
                }}
                onblur={event => {
                    event.currentTarget.value = String((rgb >> shift) & 0xff);
                }}
            />
        </label>
    {/each}
</div>

<style>
    .hue {
        background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
    }

    .hue::-webkit-slider-thumb {
        appearance: none;
        width: 1.125rem;
        height: 1.125rem;
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 0 0 1px rgb(0 0 0 / 0.35);
    }
</style>
