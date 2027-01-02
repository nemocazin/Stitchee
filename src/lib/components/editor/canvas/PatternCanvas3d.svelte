<script lang="ts">
    import MaximizeIcon from '@lucide/svelte/icons/maximize';
    import { mode } from 'mode-watcher';
    import { ResultAsync } from 'neverthrow';
    import { onDestroy, onMount } from 'svelte';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { FRAME_COLORS } from '$lib/pattern/drawing/fabricColors';
    import type { Pattern } from '$lib/pattern/pattern';
    import { log } from '$lib/shared/log';
    import type { PatternView3d, View3dError } from '$lib/view3d/patternView3d';

    /**
     * @property pattern The pattern to show in 3D.
     */
    type Props = {
        pattern: Pattern;
    };

    const { pattern }: Props = $props();

    let canvas: HTMLCanvasElement;
    let width = $state(0);
    let height = $state(0);
    let pixelRatio = $state(1);
    let view = $state.raw<PatternView3d>();
    let hasFailed = $state(false);

    let isRemoved = false;

    /** Loads the 3D library, which is only done when it is needed since it is large, then creates the view. */
    async function load(): Promise<void> {
        const module = ResultAsync.fromPromise(import('$lib/view3d/patternView3d'), (error): View3dError => {
            log.error('The 3D library cannot be loaded.', error);
            return 'webglUnavailable';
        });
        const result = await module.andThen(({ createPatternView3d }) => createPatternView3d(canvas));
        result.match(
            newView => {
                // The user can already have left the 3D view.
                if (isRemoved) {
                    newView.dispose();
                } else {
                    log.info('3D view opened.');
                    view = newView;
                }
            },
            () => {
                hasFailed = true;
            },
        );
    }

    onMount(load);
    onDestroy(() => {
        isRemoved = true;
        view?.dispose();
    });

    // The size comes first, because the first view of the pattern depends on it.
    $effect(() => {
        view?.setSize(width, height, pixelRatio);
    });
    $effect(() => {
        view?.setPattern(pattern);
    });
    $effect(() => {
        view?.setFrameColor(FRAME_COLORS[mode.current ?? 'light']);
    });
</script>

<svelte:window bind:devicePixelRatio={pixelRatio} />

<div class="absolute inset-0" bind:clientWidth={width} bind:clientHeight={height}>
    <canvas
        bind:this={canvas}
        class="size-full cursor-grab touch-none active:cursor-grabbing"
        aria-label={m.view3d_label()}
        aria-busy={!view && !hasFailed}
    ></canvas>

    {#if hasFailed}
        <p class="absolute inset-0 flex items-center justify-center text-destructive" role="alert">
            {m.view3d_error()}
        </p>
    {:else}
        <p
            class="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-card/80 px-4 py-1.5 text-xs whitespace-nowrap text-muted-foreground"
        >
            {m.view3d_hint()}
        </p>
        <div class="absolute top-4 right-4 rounded-lg bg-card/80">
            <IconButton
                label={m.view3d_reset()}
                onClick={() => {
                    view?.resetView();
                }}
            >
                <MaximizeIcon />
            </IconButton>
        </div>
    {/if}
</div>
