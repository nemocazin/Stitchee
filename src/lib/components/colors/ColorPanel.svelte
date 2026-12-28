<script lang="ts">
    import ColorSwatch from './ColorSwatch.svelte';
    import { Button } from '$lib/components/ui/button';
    import { ScrollArea } from '$lib/components/ui/scroll-area';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { Pattern } from '$lib/pattern/pattern';

    /**
     * @property onColorChange Called with the position of a color in the palette, and its new value as #RRGGBB.
     * @property pattern The pattern whose colors are listed, or undefined if there is none.
     */
    type Props = {
        onColorChange: (index: number, hex: string) => void;
        pattern: Pattern | undefined;
    };

    /**
     * A color that is about to be replaced by a copy of another one.
     * @property index The position of the color in the palette.
     * @property pattern The pattern of this palette.
     */
    type PendingCopy = {
        index: number;
        pattern: Pattern;
    };

    const { onColorChange, pattern }: Props = $props();

    const numberFormat = new Intl.NumberFormat('en');

    let pendingCopy = $state.raw<PendingCopy>();

    // The copy is canceled when the pattern changes, since its palette may be different.
    const targetIndex = $derived.by(() => {
        if (pendingCopy?.pattern !== pattern) {
            return undefined;
        }
        return pendingCopy?.index;
    });

    /**
     * Waits for the user to click the color to copy.
     * @param index The position of the color to replace.
     */
    function startCopy(index: number): void {
        if (pattern) {
            pendingCopy = { index, pattern };
        }
    }

    /** Stops waiting for a color to copy. */
    function cancelCopy(): void {
        pendingCopy = undefined;
    }

    /**
     * Copies a color to the one that is waiting for it.
     * @param hex The color to copy, as #RRGGBB.
     */
    function copyColor(hex: string): void {
        if (targetIndex !== undefined) {
            onColorChange(targetIndex, hex);
        }
        cancelCopy();
    }

    /**
     * Cancels the copy with the Escape key.
     * @param event The event of the pressed key.
     */
    function handleKeyDown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            cancelCopy();
        }
    }

    /**
     * Describes the number of stitches of a color.
     * @param count The number of stitches.
     * @returns The text to display.
     */
    function formatStitchCount(count: number): string {
        if (count === 1) {
            return m.colors_stitch();
        }
        return m.colors_stitches({ count: numberFormat.format(count) });
    }
</script>

<svelte:window onkeydown={handleKeyDown} />

<aside class="flex min-h-0 flex-col border-l bg-card text-card-foreground">
    <header class="flex h-16 shrink-0 items-center justify-between border-b px-5">
        <h2 class="font-semibold">
            {#if targetIndex === undefined}
                {m.colors()}
            {:else}
                {m.color_pick_hint()}
            {/if}
        </h2>
        {#if targetIndex !== undefined}
            <Button variant="outline" size="sm" onclick={cancelCopy}>{m.color_pick_cancel()}</Button>
        {:else if pattern}
            <span class="text-sm text-muted-foreground tabular-nums">{pattern.palette.length}</span>
        {/if}
    </header>

    <!-- List of the colors -->
    {#if pattern}
        <ScrollArea class="min-h-0 flex-1">
            <ul class="flex flex-col px-5 py-2">
                {#each pattern.palette as color, index (index)}
                    <li class="flex items-center gap-3 border-b py-3 last:border-b-0">
                        <ColorSwatch
                            hex={color.hex}
                            isCopyTarget={targetIndex === index}
                            isCopying={targetIndex !== undefined}
                            onChange={hex => {
                                onColorChange(index, hex);
                            }}
                            onCopy={copyColor}
                            onCopyStart={() => {
                                startCopy(index);
                            }}
                        />
                        <span class="flex-1 text-sm font-medium tabular-nums">{color.hex}</span>
                        <span class="text-xs text-muted-foreground tabular-nums">
                            {formatStitchCount(color.count)}
                        </span>
                    </li>
                {/each}
            </ul>
        </ScrollArea>
    {:else}
        <p class="p-5 text-sm text-muted-foreground">{m.colors_empty()}</p>
    {/if}
</aside>
