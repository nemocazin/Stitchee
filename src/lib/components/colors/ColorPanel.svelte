<script lang="ts">
    import { ScrollArea } from '$lib/components/ui/scroll-area';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { Pattern } from '$lib/pattern/pattern';

    /**
     * @property pattern The pattern whose colors are listed, or undefined if there is none.
     */
    type Props = {
        pattern: Pattern | undefined;
    };

    const { pattern }: Props = $props();

    const numberFormat = new Intl.NumberFormat('en');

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

<aside class="flex min-h-0 flex-col border-l bg-card text-card-foreground">
    <header class="flex h-16 shrink-0 items-center justify-between border-b px-5">
        <h2 class="font-semibold">{m.colors()}</h2>
        {#if pattern}
            <span class="text-sm text-muted-foreground tabular-nums">{pattern.palette.length}</span>
        {/if}
    </header>

    <!-- List of the colors -->
    {#if pattern}
        <ScrollArea class="min-h-0 flex-1">
            <ul class="flex flex-col px-5 py-2">
                {#each pattern.palette as color (color.hex)}
                    <li class="flex items-center gap-3 border-b py-3 last:border-b-0">
                        <span
                            class="size-10 shrink-0 rounded-lg border border-foreground/15"
                            style:background-color={color.hex}
                        ></span>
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
