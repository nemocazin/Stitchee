<script lang="ts" generics="Value extends string">
    import type { Component } from 'svelte';
    import Hint from './Hint.svelte';
    import * as ToggleGroup from '$lib/components/ui/toggle-group';
    import { cn } from '$lib/utils';

    /**
     * A button of the group.
     * @property icon The icon of the button.
     * @property label The text of the button.
     * @property shortcut The key that selects the value, if any. It is only shown with the hidden labels.
     * @property value The value selected by the button.
     */
    type Choice = {
        icon: Component;
        label: string;
        shortcut?: string;
        value: Value;
    };

    /**
     * @property choices The buttons, from left to right.
     * @property isDisabled True if the value cannot be changed.
     * @property isFullWidth True to share all the available width between the buttons.
     * @property isIconOnly True to hide the labels, which are then shown when a button is hovered.
     * @property label The description of the group, for screen readers.
     * @property onChange Called when another value is selected.
     * @property value The selected value.
     */
    type Props = {
        choices: Choice[];
        isDisabled?: boolean;
        isFullWidth?: boolean;
        isIconOnly?: boolean;
        label: string;
        onChange: (value: Value) => void;
        value: Value;
    };

    const {
        choices,
        isDisabled = false,
        isFullWidth = false,
        isIconOnly = false,
        label,
        onChange,
        value,
    }: Props = $props();

    /**
     * Selects a value.
     * @details The value is empty when the active button is clicked: it is ignored to keep the button active.
     * @param newValue The value of the clicked button.
     */
    function select(newValue: string): void {
        const choice = choices.find(({ value: choiceValue }) => choiceValue === newValue);
        if (choice) {
            onChange(choice.value);
        }
    }

    const selectedClass = 'data-[state=on]:bg-selected data-[state=on]:text-selected-foreground';
</script>

{#if isIconOnly}
    <ToggleGroup.Root
        type="single"
        disabled={isDisabled}
        size="lg"
        spacing={1}
        class={cn(isFullWidth && 'w-full')}
        aria-label={label}
        bind:value={(): string => value, select}
    >
        {#each choices as { icon: Icon, label: choiceLabel, shortcut, value: choiceValue } (choiceValue)}
            <Hint label={choiceLabel} {shortcut}>
                {#snippet children(props)}
                    <ToggleGroup.Item {...props} value={choiceValue} class={selectedClass} aria-label={choiceLabel}>
                        <Icon />
                    </ToggleGroup.Item>
                {/snippet}
            </Hint>
        {/each}
    </ToggleGroup.Root>
{:else}
    <!-- All the buttons are as wide as the longest label. -->
    <ToggleGroup.Root
        type="single"
        disabled={isDisabled}
        spacing={1}
        class={cn(
            'grid auto-cols-fr grid-flow-col rounded-lg bg-background p-0.5 ring-1 ring-border ring-inset',
            isFullWidth && 'w-full',
        )}
        aria-label={label}
        bind:value={(): string => value, select}
    >
        {#each choices as { icon: Icon, label: choiceLabel, value: choiceValue } (choiceValue)}
            <ToggleGroup.Item value={choiceValue} class={selectedClass}>
                <Icon />
                {choiceLabel}
            </ToggleGroup.Item>
        {/each}
    </ToggleGroup.Root>
{/if}
