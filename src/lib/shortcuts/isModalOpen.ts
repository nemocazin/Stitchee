/**
 * Checks if a dialog or an alert covers the pattern.
 * @details The popovers are not modal, so the shortcuts still work with them.
 * @returns True if one is open.
 */
export function isModalOpen(): boolean {
    return document.querySelector('[aria-modal="true"]') !== null;
}
