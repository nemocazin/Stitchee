import type { ProjectFile } from './projectFile.svelte';
import { isInApp } from '$lib/shared/isInApp';

/** Something to do once the changes can be lost. */
type Action = () => Promise<void> | void;

/**
 * Something that waits for the user to decide what to do with the changes.
 * @property onCancel Called if it will never be done.
 * @property onContinue Does it.
 */
type WaitingAction = {
    onCancel: Action | undefined;
    onContinue: Action;
};

/**
 * Asks the user before losing the changes that are not saved.
 * @property isAsking True while the user must choose between saving the changes, losing them and giving up.
 */
export class UnsavedGuard {
    #waitingAction = $state.raw<WaitingAction>();

    // True if the window is being closed, and not reloaded.
    #isWindowClosing = false;

    // True once the user has accepted to leave the page.
    #isLeaving = false;

    readonly #file: ProjectFile;

    readonly isAsking = $derived(this.#waitingAction !== undefined);

    /**
     * Creates the guard of a project.
     * @param file The file of the project.
     */
    constructor(file: ProjectFile) {
        this.#file = file;
    }

    /**
     * Does something that loses the project, at once if it is saved. Otherwise, the user must agree first.
     * @param onContinue What to do.
     * @param onCancel Called if the user gives up.
     */
    async run(onContinue: Action, onCancel?: Action): Promise<void> {
        if (this.#file.hasUnsavedChanges) {
            this.#waitingAction = { onCancel, onContinue };
        } else {
            await onContinue();
        }
    }

    /**
     * Learns when the window is being closed, since a page cannot know if it is closed or reloaded.
     * @returns Stops listening to the window.
     */
    watchWindow(): () => void {
        if (!isInApp()) {
            return () => undefined;
        }
        return window.ipc.onWindowClose(() => {
            this.#isWindowClosing = true;
        });
    }

    /**
     * Keeps the page open while some changes are not saved, and asks what to do with them.
     * @param event The event of the page being closed or reloaded.
     */
    handleUnload(event: BeforeUnloadEvent): void {
        if (this.#isLeaving || !this.#file.hasUnsavedChanges) {
            return;
        }
        event.preventDefault();
        this.#waitingAction = {
            onCancel: () => {
                this.#isWindowClosing = false;
            },
            onContinue: () => {
                this.#leave();
            },
        };
    }

    /** Saves the changes, then does what was waiting. It is canceled if the project is not saved. */
    async saveAndContinue(): Promise<void> {
        const action = this.#takeAction();
        if (await this.#file.save()) {
            await action?.onContinue();
        } else {
            await action?.onCancel?.();
        }
    }

    /** Does what was waiting, and loses the changes. */
    async continueWithoutSaving(): Promise<void> {
        await this.#takeAction()?.onContinue();
    }

    /** Forgets what was waiting, and keeps the changes. */
    async cancel(): Promise<void> {
        await this.#takeAction()?.onCancel?.();
    }

    /**
     * Stops asking.
     * @returns What was waiting, if anything.
     */
    #takeAction(): WaitingAction | undefined {
        const action = this.#waitingAction;
        this.#waitingAction = undefined;
        return action;
    }

    /** Closes the window or reloads the page, as the user wanted. */
    #leave(): void {
        this.#isLeaving = true;
        if (this.#isWindowClosing) {
            window.close();
        } else {
            window.location.reload();
        }
    }
}
