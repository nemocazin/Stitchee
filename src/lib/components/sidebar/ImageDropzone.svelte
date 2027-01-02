<script lang="ts">
    import ImageUpIcon from '@lucide/svelte/icons/image-up';
    import * as AlertDialog from '$lib/components/ui/alert-dialog';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { ACCEPTED_EXTENSIONS, loadImage, type ImageError, type LoadedImage } from '$lib/image/loadImage';
    import { cn } from '$lib/utils';

    /**
     * @property fileName The name of the current file, or undefined if there is none.
     * @property onLoad Called with each imported image, and the name of its file.
     */
    type Props = {
        fileName: string | undefined;
        onLoad: (image: LoadedImage, fileName: string) => void;
    };

    /**
     * An import that failed.
     * @property fileName The name of the file.
     * @property reason The reason why it cannot be imported.
     */
    type ImportFailure = {
        fileName: string;
        reason: ImageError;
    };

    const { fileName, onLoad }: Props = $props();

    // Messages of the alert.
    const errorTitles: Record<ImageError, () => string> = {
        tooLarge: m.error_too_large_title,
        unreadable: m.error_unreadable_title,
        unsupported: m.error_unsupported_title,
    };
    const errorDescriptions: Record<ImageError, (inputs: { name: string }) => string> = {
        tooLarge: m.error_too_large_description,
        unreadable: m.error_unreadable_description,
        unsupported: m.error_unsupported_description,
    };

    let isDragging = $state(false);
    let isErrorOpen = $state(false);

    // Kept when the alert closes, so that its text stays during the animation.
    let failure = $state<ImportFailure>({ fileName: '', reason: 'unsupported' });

    // Number of the last import, to ignore the ones that finish after a newer one has started.
    let lastImportId = 0;

    /**
     * Imports a file, or shows an alert if it is not a valid image.
     * @param file The selected file, or undefined if there is none.
     */
    async function importFile(file: File | undefined): Promise<void> {
        if (!file) {
            return;
        }

        lastImportId += 1;
        const importId = lastImportId;
        const result = await loadImage(file);

        // Another file may have been selected while this one was loading.
        if (importId !== lastImportId) {
            result.map(({ bitmap }) => {
                bitmap.close();
            });
            return;
        }

        result.match(
            image => {
                onLoad(image, file.name);
            },
            reason => {
                failure = { fileName: file.name, reason };
                isErrorOpen = true;
            },
        );
    }

    /**
     * Prevents Electron from leaving the app to open a file dropped outside of the zone.
     * @param event The event of the dragged file.
     */
    function preventFileOpening(event: DragEvent): void {
        event.preventDefault();
    }

    /** Highlights the zone while a file is over it. */
    function handleDragOver(): void {
        isDragging = true;
    }

    /** Removes the highlight when the file leaves the zone. */
    function handleDragLeave(): void {
        isDragging = false;
    }

    /**
     * Imports the dropped file.
     * @param event The event of the dropped file.
     */
    async function handleDrop(event: DragEvent): Promise<void> {
        event.preventDefault();
        isDragging = false;
        await importFile(event.dataTransfer?.files[0]);
    }

    /**
     * Imports the file selected in the file explorer.
     * @param event The event of the file input.
     */
    async function handleFileSelect(event: Event & { currentTarget: HTMLInputElement }): Promise<void> {
        const input = event.currentTarget;
        const file = input.files?.[0];

        // Allow the same file to be selected again.
        input.value = '';

        await importFile(file);
    }

    /** Closes the alert. */
    function closeAlert(): void {
        isErrorOpen = false;
    }
</script>

<svelte:window ondragover={preventFileOpening} ondrop={preventFileOpening} />

<!-- Zone to drop or select a file -->
<label
    class={cn(
        'flex h-44 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-input bg-background px-4 text-center transition-colors',
        'hover:border-ring hover:bg-accent/50 has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
        isDragging && 'border-ring bg-accent',
    )}
    ondragover={handleDragOver}
    ondragleave={handleDragLeave}
    ondrop={handleDrop}
>
    <input type="file" accept={ACCEPTED_EXTENSIONS.join(',')} class="sr-only" onchange={handleFileSelect} />
    <span class="mb-2 grid size-12 place-items-center rounded-full bg-selected text-selected-foreground">
        <ImageUpIcon class="size-6" />
    </span>
    <span class="max-w-full truncate text-sm font-medium">{fileName ?? m.import_action()}</span>
    <span class="text-sm text-muted-foreground">
        {#if fileName === undefined}
            {m.import_hint()}
        {:else}
            {m.import_replace()}
        {/if}
    </span>
</label>

<!-- Alert shown when an import fails -->
<AlertDialog.Root bind:open={isErrorOpen}>
    <AlertDialog.Content>
        <AlertDialog.Header>
            <AlertDialog.Title>{errorTitles[failure.reason]()}</AlertDialog.Title>
            <AlertDialog.Description class="wrap-anywhere">
                {errorDescriptions[failure.reason]({ name: failure.fileName })}
            </AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
            <AlertDialog.Action onclick={closeAlert}>{m.error_close()}</AlertDialog.Action>
        </AlertDialog.Footer>
    </AlertDialog.Content>
</AlertDialog.Root>
