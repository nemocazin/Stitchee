<script lang="ts">
    import OptionsIcon from '@lucide/svelte/icons/settings';
    import CloseIcon from '@lucide/svelte/icons/x';
    import { version } from '$app/environment';
    import GithubIcon from '$lib/components/shared/GithubIcon.svelte';
    import Hint from '$lib/components/shared/Hint.svelte';
    import { Button, buttonVariants } from '$lib/components/ui/button';
    import * as Dialog from '$lib/components/ui/dialog';
    import * as Select from '$lib/components/ui/select';
    import { m } from '$lib/generated/paraglide/messages.js';
    import { getLocale, isLocale, locales, type Locale } from '$lib/generated/paraglide/runtime';
    import { switchLocale } from '$lib/shared/i18n.svelte';

    const PROJECT_URL = 'https://github.com/nemocazin/Stitchee';

    // Each language is written in itself, so that it can be found whatever the current one.
    const languageNames: Record<Locale, string> = { en: 'English', fr: 'Français' };

    /**
     * Changes the language of the app.
     * @param locale The value selected in the list.
     */
    function handleLanguageChange(locale: string): void {
        if (isLocale(locale)) {
            switchLocale(locale);
        }
    }
</script>

<Dialog.Root>
    <Hint label={m.options()} side="top">
        {#snippet children(props)}
            <Dialog.Trigger
                {...props}
                class={buttonVariants({ class: 'size-11', variant: 'ghost' })}
                aria-label={m.options()}
            >
                <OptionsIcon class="size-5" />
            </Dialog.Trigger>
        {/snippet}
    </Hint>

    <!-- The close button of the component is not translated, so it is replaced by the one of the header. -->
    <Dialog.Content class="gap-6 p-6 sm:max-w-lg" showCloseButton={false}>
        <Dialog.Header class="flex-row items-center justify-between">
            <Dialog.Title class="text-lg">{m.options()}</Dialog.Title>
            <Hint label={m.options_close()}>
                {#snippet children(props)}
                    <Dialog.Close
                        {...props}
                        class={buttonVariants({ size: 'icon', variant: 'ghost' })}
                        aria-label={m.options_close()}
                    >
                        <CloseIcon />
                    </Dialog.Close>
                {/snippet}
            </Hint>
        </Dialog.Header>

        <!-- One row per option -->
        <div class="flex min-h-40 flex-col gap-4">
            <div class="flex items-center justify-between gap-4">
                <span class="font-medium">{m.language()}</span>
                <Select.Root type="single" value={getLocale()} onValueChange={handleLanguageChange}>
                    <Select.Trigger class="w-44" aria-label={m.language()}>
                        {languageNames[getLocale()]}
                    </Select.Trigger>
                    <Select.Content>
                        {#each locales as locale (locale)}
                            <Select.Item value={locale} label={languageNames[locale]} />
                        {/each}
                    </Select.Content>
                </Select.Root>
            </div>
        </div>

        <Dialog.Footer class="-mx-6 -mb-6 items-center px-6 py-3 text-muted-foreground sm:justify-between">
            <span>{m.app_name()} – {m.version({ version })}</span>
            <!-- The link is opened in the browser by the main process. -->
            <Hint label={m.github_project()} side="top">
                {#snippet children(props)}
                    <Button
                        {...props}
                        variant="ghost"
                        size="icon"
                        href={PROJECT_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={m.github_project()}
                    >
                        <GithubIcon />
                    </Button>
                {/snippet}
            </Hint>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
