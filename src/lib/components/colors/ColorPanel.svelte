<script lang="ts">
    import ColorSwatch from './ColorSwatch.svelte';
    import { findDmcNumber } from '$lib/color/dmc/findDmcNumber';
    import { Button } from '$lib/components/ui/button';
    import { ScrollArea } from '$lib/components/ui/scroll-area';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { formatStitchCount } from '$lib/shared/formatStitchCount';
    import { groupColors } from '$lib/pattern/editing/groupColors';
    import type { Pattern } from '$lib/pattern/pattern';

    /**
     * @property activeColor The color to highlight, as #RRGGBB, or undefined if there is none.
     * @property onColorChange Called with the position of a color in the palette, its new value as #RRGGBB,
     * and a symbol shared by the changes to undo together.
     * @property pattern The pattern whose colors are listed, or undefined if it cannot be created.
     */
    type Props = {
        activeColor: string | undefined;
        onColorChange: (index: number, hex: string, group?: symbol) => void;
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

    const { activeColor, onColorChange, pattern }: Props = $props();

    // Positions in the palette of the color whose picker is open.
    let editedIndexes = $state.raw<number[]>([]);

    const colorGroups = $derived(groupColors(pattern?.palette ?? [], editedIndexes));

    let list = $state<HTMLElement>();

    // Show the highlighted color, which can be anywhere in a long list.
    $effect(() => {
        if (activeColor !== undefined) {
            list?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
        }
    });

    let pendingCopy = $state.raw<PendingCopy>();

    // The copy is canceled when the pattern changes, since its palette may be different.
    const targetIndex = $derived.by(() => {
        if (pendingCopy?.pattern !== pattern) {
            return undefined;
        }
        return pendingCopy?.index;
    });

    /**
     * Remembers the color whose picker is open.
     * @details Once the picker is closed, the color is grouped with the ones that are the same.
     * @param indexes The positions of the color in the palette.
     * @param isOpen True if its picker is opened, false if it is closed.
     */
    function handlePickerChange(indexes: number[], isOpen: boolean): void {
        if (isOpen) {
            editedIndexes = indexes;
        } else {
            editedIndexes = [];
        }
    }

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
            <span class="text-sm text-muted-foreground tabular-nums">{colorGroups.length}</span>
        {/if}
    </header>

    <!-- List of the colors -->
    {#if colorGroups.length > 0}
        <ScrollArea class="min-h-0 flex-1">
            <ul bind:this={list} class="flex flex-col px-5 py-2">
                {#each colorGroups as { count, hex, index, indexes } (index)}
                    <li
                        class={[
                            '-mx-2 flex items-center gap-3 border-b px-2 py-3 last:border-b-0',
                            { 'rounded-lg bg-accent ring-2 ring-ring ring-inset': hex === activeColor },
                        ]}
                        aria-current={hex === activeColor}
                    >
                        <ColorSwatch
                            {hex}
                            isCopyTarget={targetIndex !== undefined && indexes.includes(targetIndex)}
                            isCopying={targetIndex !== undefined}
                            isOpen={editedIndexes.includes(index)}
                            onChange={(newHex, group) => {
                                onColorChange(index, newHex, group);
                            }}
                            onCopy={copyColor}
                            onCopyStart={() => {
                                startCopy(index);
                            }}
                            onOpenChange={isOpen => {
                                handlePickerChange(indexes, isOpen);
                            }}
                        />
                        <span class="flex flex-1 flex-col whitespace-nowrap tabular-nums">
                            <span class="text-sm font-medium">{hex}</span>
                            <span class="text-xs text-muted-foreground">
                                {m.colors_dmc({ number: findDmcNumber(hex) })}
                            </span>
                        </span>
                        <span class="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                            {formatStitchCount(count)}
                        </span>
                    </li>
                {/each}
            </ul>
        </ScrollArea>
    {:else}
        <p class="p-5 text-sm text-muted-foreground">{m.colors_empty()}</p>
    {/if}
</aside>
