<script lang="ts">
    import MoreIcon from '@lucide/svelte/icons/ellipsis';
    import MirrorOptions from './MirrorOptions.svelte';
    import StitchButton from '../stitch/StitchButton.svelte';
    import StitchColorChooser from '../stitch/StitchColorChooser.svelte';
    import { Button } from '$lib/components/ui/button';
    import * as Popover from '$lib/components/ui/popover';
    import { Separator } from '$lib/components/ui/separator';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { STITCHES, type PatternColor, type Stitch } from '$lib/pattern/pattern';
    import type { Pencil } from '$lib/project/pencil.svelte';

    /** Space taken by a button and the gap after it, in pixels. */
    const BUTTON_SPACE = 36;

    /**
     * @property hasMirror True if the tool can use the mirror of the pencil.
     * @property palette The colors of the pattern.
     * @property pencil The pencil to change.
     */
    type Props = {
        hasMirror: boolean;
        palette: PatternColor[];
        pencil: Pencil;
    };

    const { hasMirror, palette, pencil }: Props = $props();

    const { color: hex, mirror, stitch } = $derived(pencil);

    // Width available for the stitches, in pixels.
    let width = $state(0);
    let isMenuOpen = $state(false);

    const visibleStitches = $derived(getVisibleStitches());
    const hiddenStitches = $derived(STITCHES.filter(value => !visibleStitches.includes(value)));

    /**
     * Chooses the stitches that fit in the toolbar. The others are in a menu.
     * @returns The stitches, which always include the current one.
     */
    function getVisibleStitches(): Stitch[] {
        const buttonCount = Math.floor(width / BUTTON_SPACE);
        if (buttonCount >= STITCHES.length) {
            return [...STITCHES];
        }

        // Keep a place for the button of the menu, and one for the current stitch.
        const stitches = STITCHES.slice(0, Math.max(1, buttonCount - 1));
        if (stitches.includes(stitch)) {
            return stitches;
        }
        return [...stitches.slice(0, -1), stitch];
    }

    /**
     * Selects a stitch, and closes the menu if it is open.
     * @param newStitch The new stitch.
     */
    function selectStitch(newStitch: Stitch): void {
        isMenuOpen = false;
        pencil.stitch = newStitch;
    }
</script>

<Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />

<!-- Color -->
<Popover.Root>
    <Popover.Trigger
        class="size-8 shrink-0 cursor-pointer rounded-lg border border-foreground/15 outline-none hover:ring-3 hover:ring-ring/50 focus-visible:ring-3 focus-visible:ring-ring"
        style="background-color: {hex}"
        aria-label={m.pencil_color({ hex })}
        title={m.pencil_color({ hex })}
    />
    <Popover.Content align="start" sideOffset={12} class="w-64 gap-3 p-3">
        <StitchColorChooser
            {hex}
            {palette}
            onChange={newHex => {
                pencil.pickColor(newHex);
            }}
        />
    </Popover.Content>
</Popover.Root>

<!-- Mirror -->
{#if hasMirror}
    <MirrorOptions
        {mirror}
        onChange={newMirror => {
            pencil.mirror = newMirror;
        }}
    />
    <Separator orientation="vertical" class="data-vertical:h-6 data-vertical:self-center" />
{/if}

<!-- Stitches -->
<div class="flex min-w-17 flex-1 gap-1" role="group" aria-label={m.stitch_type()} bind:clientWidth={width}>
    {#each visibleStitches as value (value)}
        <StitchButton isSelected={value === stitch} stitch={value} onSelect={selectStitch} />
    {/each}
    {#if hiddenStitches.length > 0}
        <Popover.Root bind:open={isMenuOpen}>
            <Popover.Trigger>
                {#snippet child({ props })}
                    <Button {...props} variant="ghost" size="icon" aria-label={m.stitch_more()} title={m.stitch_more()}>
                        <MoreIcon />
                    </Button>
                {/snippet}
            </Popover.Trigger>
            <Popover.Content align="end" sideOffset={12} class="grid w-auto grid-cols-4 gap-1 p-2">
                {#each hiddenStitches as value (value)}
                    <StitchButton isSelected={false} stitch={value} onSelect={selectStitch} />
                {/each}
            </Popover.Content>
        </Popover.Root>
    {/if}
</div>
