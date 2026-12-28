<script lang="ts">
    import { ScrollArea } from '$lib/components/ui/scroll-area';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { countStitches, type Pattern } from '$lib/pattern';

    const { pattern }: { pattern: Pattern } = $props();

    const counts = $derived(countStitches(pattern));
</script>

<aside class="flex min-h-0 flex-col border-l bg-card text-card-foreground">
    <header class="flex h-16 shrink-0 items-center justify-between border-b px-5">
        <h2 class="font-semibold">{m.colors()}</h2>
        <span class="text-sm text-muted-foreground tabular-nums">{pattern.palette.length}</span>
    </header>

    <ScrollArea class="min-h-0 flex-1">
        <ul class="flex flex-col px-5 py-2">
            {#each pattern.palette as color, index (color.code)}
                <li class="flex items-center gap-3 border-b py-3 last:border-b-0">
                    <span
                        class="size-10 shrink-0 rounded-lg border border-foreground/15"
                        style:background-color={color.hex}
                    ></span>
                    <div class="min-w-0 flex-1">
                        <p class="truncate text-sm font-medium">{color.name}</p>
                        <p class="text-xs text-muted-foreground">{m.colors_code({ code: color.code })}</p>
                    </div>
                    <span class="text-xs text-muted-foreground tabular-nums">
                        {m.colors_stitches({ count: counts[index] ?? 0 })}
                    </span>
                </li>
            {/each}
        </ul>
    </ScrollArea>
</aside>
