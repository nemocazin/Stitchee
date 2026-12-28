<script lang="ts">
    import CircleIcon from '@lucide/svelte/icons/circle';
    import DownloadIcon from '@lucide/svelte/icons/download';
    import FlowerIcon from '@lucide/svelte/icons/flower-2';
    import SquareIcon from '@lucide/svelte/icons/square';
    import { version } from '$app/environment';
    import ImageDropzone from '$lib/components/image-dropzone.svelte';
    import ThemeToggle from '$lib/components/theme-toggle.svelte';
    import { Button } from '$lib/components/ui/button';
    import { Slider } from '$lib/components/ui/slider';
    import * as ToggleGroup from '$lib/components/ui/toggle-group';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { PatternShape } from '$lib/pattern';

    interface Props {
        resolution: number;
        shape: PatternShape;
    }

    let { resolution = $bindable(), shape = $bindable() }: Props = $props();
</script>

<aside class="flex min-h-0 flex-col border-r bg-card text-card-foreground">
    <header class="flex h-16 shrink-0 items-center gap-2.5 border-b px-5">
        <FlowerIcon class="size-6 text-ring" />
        <h1 class="flex-1 text-lg font-semibold tracking-tight">{m.app_name()}</h1>
        <ThemeToggle />
    </header>

    <div class="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto p-5">
        <section class="flex flex-col gap-3">
            <h2 class="text-sm font-medium">{m.import_title()}</h2>
            <ImageDropzone />
        </section>

        <section class="flex flex-col gap-4">
            <div class="flex items-baseline justify-between">
                <h2 class="text-sm font-medium">{m.resolution()}</h2>
                <span class="text-sm text-muted-foreground tabular-nums">{resolution}%</span>
            </div>
            <Slider type="single" bind:value={resolution} min={0} max={100} step={1} aria-label={m.resolution()} />
        </section>

        <section class="flex flex-col gap-3">
            <h2 class="text-sm font-medium">{m.shape()}</h2>
            <!-- An empty value means that the active button was clicked: keep it active. -->
            <ToggleGroup.Root
                type="single"
                variant="outline"
                size="lg"
                class="w-full"
                aria-label={m.shape()}
                bind:value={
                    (): string => shape,
                    value => {
                        if (value === 'circle' || value === 'square') {
                            shape = value;
                        }
                    }
                }
            >
                <ToggleGroup.Item
                    value="circle"
                    class="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                    <CircleIcon />
                    {m.shape_circle()}
                </ToggleGroup.Item>
                <ToggleGroup.Item
                    value="square"
                    class="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                    <SquareIcon />
                    {m.shape_square()}
                </ToggleGroup.Item>
            </ToggleGroup.Root>
        </section>

        <Button size="lg" class="h-11 shrink-0">
            <DownloadIcon />
            {m.export()}
        </Button>
    </div>

    <footer class="shrink-0 border-t px-5 py-3 text-xs text-muted-foreground">{m.version({ version })}</footer>
</aside>
