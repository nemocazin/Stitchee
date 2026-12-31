<script lang="ts">
    // These icons are named after their axis, which is perpendicular to the direction of the reflection.
    import VerticalIcon from '@lucide/svelte/icons/carets-to-axis-dashed-horizontal';
    import HorizontalIcon from '@lucide/svelte/icons/carets-to-axis-dashed-vertical';
    import ToggleButton from '$lib/components/shared/ToggleButton.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
    import type { Mirror } from '$lib/pattern/editing/mirrorStitches';

    /**
     * @property mirror The directions in which the drawing is reflected.
     * @property onChange Called with the new directions.
     */
    type Props = {
        mirror: Mirror;
        onChange: (mirror: Mirror) => void;
    };

    const { mirror, onChange }: Props = $props();

    const buttons = $derived([
        {
            change: { isHorizontal: !mirror.isHorizontal },
            icon: HorizontalIcon,
            isActive: mirror.isHorizontal,
            label: m.mirror_horizontal(),
        },
        {
            change: { isVertical: !mirror.isVertical },
            icon: VerticalIcon,
            isActive: mirror.isVertical,
            label: m.mirror_vertical(),
        },
    ]);
</script>

<div class="flex shrink-0 gap-1" role="group" aria-label={m.mirror()}>
    {#each buttons as { change, icon: Icon, isActive, label } (label)}
        <ToggleButton
            isPressed={isActive}
            {label}
            onClick={() => {
                onChange({ ...mirror, ...change });
            }}
        >
            <Icon />
        </ToggleButton>
    {/each}
</div>
