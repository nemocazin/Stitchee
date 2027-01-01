<script lang="ts" generics="Value extends string">
    import type { Component } from 'svelte';
    import * as ToggleGroup from '$lib/components/ui/toggle-group';
    import { cn } from '$lib/utils';

    /**
     * A button of the group.
     * @property icon The icon of the button.
     * @property label The text of the button.
     * @property value The value selected by the button.
     */
    type Choice = {
        icon: Component;
        label: string;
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

    const itemClass = $derived(
        cn('data-[state=on]:bg-primary data-[state=on]:text-primary-foreground', isFullWidth && 'flex-1'),
    );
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
        {#each choices as { icon: Icon, label: choiceLabel, value: choiceValue } (choiceValue)}
            <ToggleGroup.Item value={choiceValue} class={itemClass} aria-label={choiceLabel} title={choiceLabel}>
                <Icon />
            </ToggleGroup.Item>
        {/each}
    </ToggleGroup.Root>
{:else}
    <ToggleGroup.Root
        type="single"
        disabled={isDisabled}
        size="lg"
        variant="outline"
        class={cn(isFullWidth && 'w-full')}
        aria-label={label}
        bind:value={(): string => value, select}
    >
        {#each choices as { icon: Icon, label: choiceLabel, value: choiceValue } (choiceValue)}
            <ToggleGroup.Item value={choiceValue} class={itemClass}>
                <Icon />
                {choiceLabel}
            </ToggleGroup.Item>
        {/each}
    </ToggleGroup.Root>
{/if}
