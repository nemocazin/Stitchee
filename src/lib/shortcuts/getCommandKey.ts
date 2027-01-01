/**
 * Gives the key that is pressed with Ctrl, or Cmd on macOS.
 * @param event The event of the pressed key.
 * @returns The key in lower case, after `shift+` if Shift is pressed too, or undefined without Ctrl.
 */
export function getCommandKey(event: KeyboardEvent): string | undefined {
    // On some keyboards, AltGr is the same as Ctrl and Alt: it writes a character.
    if ((!event.ctrlKey && !event.metaKey) || event.altKey) {
        return undefined;
    }

    const key = event.key.toLowerCase();
    if (event.shiftKey) {
        return `shift+${key}`;
    }
    return key;
}
