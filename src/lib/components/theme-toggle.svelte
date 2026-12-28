<script lang="ts">
    import MoonIcon from '@lucide/svelte/icons/moon';
    import SunIcon from '@lucide/svelte/icons/sun';
    import { toggleMode } from 'mode-watcher';
    import { Button } from '$lib/components/ui/button';
    import { m } from '$lib/generated/paraglide/messages.js';
</script>

<Button variant="ghost" size="icon-lg" onclick={toggleMode} aria-label={m.theme_toggle()} title={m.theme_toggle()}>
    <SunIcon class="size-5 dark:hidden" />
    <MoonIcon class="hidden size-5 dark:block" />
</Button>
