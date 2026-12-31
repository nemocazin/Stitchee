<script lang="ts">
    import MoonIcon from '@lucide/svelte/icons/moon';
    import SunIcon from '@lucide/svelte/icons/sun';
    import { toggleMode } from 'mode-watcher';
    import IconButton from '$lib/components/shared/IconButton.svelte';
    import { m } from '$lib/generated/paraglide/messages.js';
</script>

<IconButton label={m.theme_toggle()} onClick={toggleMode}>
    <SunIcon class="size-5 dark:hidden" />
    <MoonIcon class="hidden size-5 dark:block" />
</IconButton>
