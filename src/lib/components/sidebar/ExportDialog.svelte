<script lang="ts">
    import ContrastIcon from '@lucide/svelte/icons/contrast';
    import DownloadIcon from '@lucide/svelte/icons/download';
    import PaletteIcon from '@lucide/svelte/icons/palette';
    import CloseIcon from '@lucide/svelte/icons/x';
    import ChoiceGroup from '$lib/components/shared/ChoiceGroup.svelte';
    import Hint from '$lib/components/shared/Hint.svelte';
    import { Button, buttonVariants } from '$lib/components/ui/button';
    import * as Dialog from '$lib/components/ui/dialog';
    import * as Select from '$lib/components/ui/select';
    import type { ColorMode } from '$lib/export/colorMode';
    import { countPdfPages, createPdf } from '$lib/export/createPdf';
    import { DEFAULT_FABRIC_COUNT, FABRIC_COUNTS, getFinishedSize, type FabricCount } from '$lib/export/chart/fabric';
    import { saveFile } from '$lib/export/saveFile';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { formatNumber } from '$lib/shared/i18n.svelte';
    import type { Pattern } from '$lib/pattern/pattern';
    import { getProjectTitle } from '$lib/project/projectTitle';

    /**
     * @property fileName The name of the file of the image, if any.
     * @property pattern The pattern to export, or undefined if there is none.
     */
    type Props = {
        fileName: string | undefined;
        pattern: Pattern | undefined;
    };

    const { fileName, pattern }: Props = $props();

    let colorMode = $state<ColorMode>('color');
    let fabricCount = $state<FabricCount>(DEFAULT_FABRIC_COUNT);
    let isOpen = $state(false);
    let isSaving = $state(false);
    let hasFailed = $state(false);

    const isEmpty = $derived(pattern?.palette.some(({ count }) => count > 0) !== true);

    const title = $derived(getProjectTitle(fileName));

    const finishedSize = $derived.by(() => {
        const { height, width } = getFinishedSize(pattern ?? { columns: 0, rows: 0 }, fabricCount);
        return m.export_size({ height: formatNumber(height), width: formatNumber(width) });
    });

    /**
     * Changes the fabric.
     * @param value The value selected in the list.
     */
    function handleFabricChange(value: string): void {
        fabricCount = FABRIC_COUNTS.find(count => String(count) === value) ?? fabricCount;
    }

    /**
     * Creates the PDF, then lets the user choose where to save it.
     * @param exportedPattern The pattern to export.
     */
    async function save(exportedPattern: Pattern): Promise<void> {
        isSaving = true;
        hasFailed = false;
        await createPdf({ colorMode, fabricCount, pattern: exportedPattern, title }).match(
            file => {
                saveFile(file, `${title}.pdf`);
                isOpen = false;
            },
            () => {
                hasFailed = true;
            },
        );
        isSaving = false;
    }
</script>

<Dialog.Root
    bind:open={isOpen}
    onOpenChange={() => {
        // The error of a previous export is not shown again.
        hasFailed = false;
    }}
>
    <Dialog.Trigger disabled={isEmpty}>
        {#snippet child({ props })}
            <!-- It is gray when it is disabled, because a paler pink looks like a button that can be used. -->
            <Button
                {...props}
                size="lg"
                class="h-11 flex-1 disabled:bg-foreground/10 disabled:text-foreground/45 disabled:opacity-100"
            >
                <DownloadIcon />
                {m.export()}
            </Button>
        {/snippet}
    </Dialog.Trigger>

    <Dialog.Content class="gap-6 p-6 sm:max-w-md" showCloseButton={false}>
        <Dialog.Header class="flex-row items-center justify-between">
            <Dialog.Title class="text-lg">{m.export_title()}</Dialog.Title>
            <Hint label={m.export_close()}>
                {#snippet children(props)}
                    <Dialog.Close
                        {...props}
                        class={buttonVariants({ size: 'icon', variant: 'ghost' })}
                        aria-label={m.export_close()}
                    >
                        <CloseIcon />
                    </Dialog.Close>
                {/snippet}
            </Hint>
        </Dialog.Header>

        {#if pattern}
            <div class="flex flex-col gap-4">
                <div class="flex items-center justify-between gap-4">
                    <span class="font-medium">{m.export_fabric()}</span>
                    <Select.Root type="single" value={String(fabricCount)} onValueChange={handleFabricChange}>
                        <Select.Trigger class="w-44" aria-label={m.export_fabric()}>
                            {m.export_aida({ count: fabricCount })}
                        </Select.Trigger>
                        <Select.Content>
                            {#each FABRIC_COUNTS as count (count)}
                                <Select.Item value={String(count)} label={m.export_aida({ count })} />
                            {/each}
                        </Select.Content>
                    </Select.Root>
                </div>
                <div class="flex items-center justify-between gap-4">
                    <span class="font-medium">{m.export_color_mode()}</span>
                    <ChoiceGroup
                        label={m.export_color_mode()}
                        choices={[
                            { icon: PaletteIcon, label: m.export_color(), value: 'color' },
                            { icon: ContrastIcon, label: m.export_black_and_white(), value: 'blackAndWhite' },
                        ]}
                        value={colorMode}
                        onChange={mode => {
                            colorMode = mode;
                        }}
                    />
                </div>
                <div class="flex justify-between gap-4">
                    <span class="font-medium">{m.export_finished_size()}</span>
                    <span class="tabular-nums">
                        {finishedSize}
                    </span>
                </div>
                <div class="flex justify-between gap-4">
                    <span class="font-medium">{m.export_pages()}</span>
                    <span class="tabular-nums">{formatNumber(countPdfPages(pattern))}</span>
                </div>
            </div>

            {#if hasFailed}
                <p class="text-destructive" role="alert">{m.export_error()}</p>
            {/if}

            <Button
                size="lg"
                disabled={isSaving}
                onclick={async () => {
                    await save(pattern);
                }}
            >
                {#if isSaving}
                    {m.export_saving()}
                {:else}
                    {m.export_save()}
                {/if}
            </Button>
        {/if}
    </Dialog.Content>
</Dialog.Root>
