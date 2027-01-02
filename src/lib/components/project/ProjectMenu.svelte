<script lang="ts">
    import MenuIcon from '@lucide/svelte/icons/chevron-down';
    import NewIcon from '@lucide/svelte/icons/file-plus';
    import OpenIcon from '@lucide/svelte/icons/folder-open';
    import SaveIcon from '@lucide/svelte/icons/save';
    import SaveAsIcon from '@lucide/svelte/icons/save-all';
    import Hint from '$lib/components/shared/Hint.svelte';
    import { Button } from '$lib/components/ui/button';
    import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { ProjectFile } from '$lib/project/file/projectFile.svelte';

    /**
     * @property file The file of the project.
     * @property onNew Called when the user wants to start a blank project.
     * @property onOpen Called when the user wants to open another project.
     */
    type Props = {
        file: ProjectFile;
        onNew: () => void;
        onOpen: () => void;
    };

    const { file, onNew, onOpen }: Props = $props();

    const status = $derived.by(() => {
        if (file.hasUnsavedChanges) {
            return m.project_unsaved();
        }
        if (file.name === undefined) {
            return m.project_blank();
        }
        return m.project_saved();
    });

    /** Saves the project in its file. */
    async function save(): Promise<void> {
        await file.save();
    }

    /** Saves the project in another file. */
    async function saveAs(): Promise<void> {
        await file.saveAs();
    }

    // The groups of the menu, which are separated by a line.
    const groups = $derived([
        {
            items: [
                { icon: NewIcon, label: m.project_new(), onSelect: onNew, shortcut: m.shortcut({ key: 'N' }) },
                { icon: OpenIcon, label: m.project_open(), onSelect: onOpen, shortcut: m.shortcut({ key: 'O' }) },
            ],
            isDisabled: file.isBusy,
            name: 'start',
        },
        {
            items: [
                { icon: SaveIcon, label: m.project_save(), onSelect: save, shortcut: m.shortcut({ key: 'S' }) },
                {
                    icon: SaveAsIcon,
                    label: m.project_save_as(),
                    onSelect: saveAs,
                    shortcut: m.shortcut_shift({ key: 'S' }),
                },
            ],
            isDisabled: !file.canSave,
            name: 'save',
        },
    ]);
</script>

<section class="flex gap-2">
    <h2 class="sr-only">{m.project()}</h2>

    <DropdownMenu.Root>
        <Hint label={file.title}>
            {#snippet children(hintProps)}
                <DropdownMenu.Trigger {...hintProps}>
                    {#snippet child({ props })}
                        <Button
                            {...props}
                            variant="outline"
                            class="h-12 min-w-0 flex-1 justify-start gap-2.5 px-3 text-left"
                        >
                            {#if file.hasUnsavedChanges}
                                <span class="size-2 shrink-0 rounded-full bg-primary"></span>
                            {/if}
                            <span class="flex min-w-0 flex-1 flex-col">
                                <span class="truncate">{file.title}</span>
                                <span class="truncate text-xs font-normal text-muted-foreground">{status}</span>
                            </span>
                            <MenuIcon class="text-muted-foreground" />
                        </Button>
                    {/snippet}
                </DropdownMenu.Trigger>
            {/snippet}
        </Hint>

        <!-- As wide as the section, so that the longest label fits with its shortcut. -->
        <DropdownMenu.Content class="w-70">
            {#each groups as { isDisabled, items, name }, index (name)}
                {#if index > 0}
                    <DropdownMenu.Separator />
                {/if}
                {#each items as { icon: Icon, label, onSelect, shortcut } (label)}
                    <DropdownMenu.Item class="gap-2.5 px-2.5 py-2" disabled={isDisabled} {onSelect}>
                        <Icon />
                        {label}
                        <DropdownMenu.Shortcut class="tracking-normal">{shortcut}</DropdownMenu.Shortcut>
                    </DropdownMenu.Item>
                {/each}
            {/each}
        </DropdownMenu.Content>
    </DropdownMenu.Root>

    <Hint label={m.project_save()} shortcut={m.shortcut({ key: 'S' })}>
        {#snippet children(props)}
            <Button
                {...props}
                variant="ghost"
                class="size-12"
                disabled={!file.canSave}
                aria-label={m.project_save()}
                onclick={save}
            >
                <SaveIcon class="size-5" />
            </Button>
        {/snippet}
    </Hint>
</section>
