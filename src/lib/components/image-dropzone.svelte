<script lang="ts">
    import ImageUpIcon from '@lucide/svelte/icons/image-up';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { cn } from '$lib/utils';

    const ACCEPTED_TYPES = ['image/png', 'image/jpeg'];

    // Only the name is kept for now: the image is not processed yet.
    let fileName = $state<string>();
    let isInvalid = $state(false);
    let isDragging = $state(false);

    function selectFile(file: File | undefined) {
        if (!file) {
            return;
        }
        isInvalid = !ACCEPTED_TYPES.includes(file.type);
        if (!isInvalid) {
            fileName = file.name;
        }
    }

    function handleDrop(event: DragEvent) {
        event.preventDefault();
        isDragging = false;
        selectFile(event.dataTransfer?.files[0]);
    }
</script>

<!-- Without this, dropping a file outside of the zone makes Electron leave the app to open the file. -->
<svelte:window ondragover={event => event.preventDefault()} ondrop={event => event.preventDefault()} />

<label
    class={cn(
        'flex h-52 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-input bg-background px-4 text-center transition-colors',
        'hover:border-ring hover:bg-accent/50 has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
        isDragging && 'border-ring bg-accent',
    )}
    ondragover={() => {
        isDragging = true;
    }}
    ondragleave={() => {
        isDragging = false;
    }}
    ondrop={handleDrop}
>
    <input
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        class="sr-only"
        onchange={event => {
            selectFile(event.currentTarget.files?.[0]);
            // Allows the same file to be selected again.
            event.currentTarget.value = '';
        }}
    />
    <span class="mb-2 grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
        <ImageUpIcon class="size-6" />
    </span>
    <span class="max-w-full truncate text-sm font-medium">{fileName ?? m.import_action()}</span>
    <span class="text-sm text-muted-foreground">{fileName === undefined ? m.import_hint() : m.import_replace()}</span>
    {#if isInvalid}
        <span class="text-sm text-destructive" role="alert">{m.import_invalid()}</span>
    {/if}
</label>
