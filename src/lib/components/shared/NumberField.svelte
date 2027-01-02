<script lang="ts">
    import Hint from './Hint.svelte';
    import { clamp } from '$lib/shared/clamp';
    import { Input } from '$lib/components/ui/input';

    /**
     * @property label The description of the field.
     * @property max The largest number allowed.
     * @property min The smallest number allowed.
     * @property onChange Called with the new number, once the user has finished typing it.
     * @property value The current number.
     */
    type Props = {
        label: string;
        max: number;
        min: number;
        onChange: (value: number) => void;
        value: number;
    };

    const { label, max, min, onChange, value }: Props = $props();

    // What is being typed, which is empty or invalid for a moment.
    let draft = $derived<number | null | undefined>(value);

    /** Uses the closest number allowed, or the current one if the field is empty. */
    function handleChange(): void {
        const newValue = clamp(Math.round(draft ?? value), min, max);
        if (newValue !== value) {
            onChange(newValue);
        }

        // The change can be refused, or wait for a confirmation.
        draft = value;
    }

    /**
     * Forgets the typed number with the Escape key.
     * @param event The event of the pressed key.
     */
    function handleKeyDown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            draft = value;
        }
    }
</script>

<Hint {label}>
    {#snippet children(props)}
        <Input
            {...props}
            class="text-center tabular-nums"
            type="number"
            {min}
            {max}
            bind:value={draft}
            aria-label={label}
            onchange={handleChange}
            onkeydown={handleKeyDown}
        />
    {/snippet}
</Hint>
