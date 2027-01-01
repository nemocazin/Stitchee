<script lang="ts">
    import type { EditorView } from '$lib/editor/editorView.svelte';
    import { getRulerLayout, type Box, type RulerLabel } from '$lib/editor/rulerLayout';
    import type { Measure } from '$lib/editor/tools/editorTool';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { formatNumber } from '$lib/shared/i18n.svelte';

    /**
     * @property measure The cells to join.
     * @property view The zoom and the position of the pattern.
     */
    type Props = {
        measure: Measure;
        view: EditorView;
    };

    const { measure, view }: Props = $props();

    const { columnLabel, ends, path, rowLabel } = $derived(getRulerLayout(measure, view));
</script>

{#snippet box({ height, width, x, y }: Box, boxClass: string)}
    <div
        class={['absolute', boxClass]}
        style:height="{height}px"
        style:left="{x}px"
        style:top="{y}px"
        style:width="{width}px"
    ></div>
{/snippet}

{#snippet label({ center, count }: RulerLabel, description: string)}
    <span
        class="absolute -translate-x-1/2 -translate-y-1/2 rounded-md bg-foreground px-2 py-0.5 text-sm font-semibold text-background tabular-nums shadow-md"
        style:left="{center.x}px"
        style:top="{center.y}px"
        role="img"
        aria-label={description}
    >
        {formatNumber(count)}
    </span>
{/snippet}

<div class="pointer-events-none absolute inset-0 overflow-hidden">
    {#each path as part, index (index)}
        {@render box(part, 'bg-ring/60')}
    {/each}

    <!-- In black and white to be visible on any color -->
    {#each ends as end, index (index)}
        {@render box(end, 'ring-2 ring-white outline-2 outline-black')}
    {/each}

    {#if columnLabel}
        {@render label(columnLabel, m.ruler_columns({ count: columnLabel.count }))}
    {/if}
    {#if rowLabel}
        {@render label(rowLabel, m.ruler_rows({ count: rowLabel.count }))}
    {/if}
</div>
