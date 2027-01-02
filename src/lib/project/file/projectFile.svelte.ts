import { okAsync, type ResultAsync } from 'neverthrow';
import { decodeProject, encodeProject } from './projectContent';
import { readProjectFile, writeProjectFile, type FileLocation } from './projectStorage';
import { m } from '$lib/generated/paraglide/messages.js';
import { decodeImage } from '$lib/image/loadImage';
import type { PatternProject, ProjectSnapshot } from '$lib/project/patternProject.svelte';
import { getProjectTitle } from '$lib/project/projectTitle';
import { formatFileSize, log } from '$lib/shared/log';

/** Reason why a project cannot be saved or opened. */
export type ProjectFileError = 'damaged' | 'tooRecent' | 'unreadable' | 'unwritable';

/**
 * A project that could not be saved or opened.
 * @property name The name of the file.
 * @property reason What happened.
 */
export type ProjectFileFailure = {
    name: string;
    reason: ProjectFileError;
};

/**
 * The file in which a project is saved.
 * @property location Where the file is.
 * @property startId Identifies what the project was started from when it was saved.
 */
type SavedFile = {
    location: FileLocation;
    startId: symbol;
};

/**
 * Decodes the image of a saved project.
 * @param project The saved project.
 * @returns The image, if the project has one, or an error if it is damaged.
 */
function decodeProjectImage({ settings }: ProjectSnapshot): ResultAsync<ImageBitmap | undefined, ProjectFileError> {
    if (!settings.imageFile) {
        return okAsync(undefined);
    }
    return decodeImage(settings.imageFile).mapErr(() => 'damaged');
}

/**
 * Saves a project in a file, and opens another one.
 * @property canSave True if there is something to save, and if no file is being used.
 * @property failure The last file that could not be saved or opened, until it is dismissed.
 * @property hasUnsavedChanges True if the pattern is not the one of the file.
 * @property isBusy True while a file is read or written.
 * @property name The name of the file, or undefined if the project has none.
 * @property title The name of the file, or the one to suggest for it.
 */
export class ProjectFile {
    #file = $state.raw<SavedFile>();
    #failure = $state.raw<ProjectFileFailure>();
    #isBusy = $state(false);

    // Position in the history of the pattern that is saved.
    #savedPosition = $state.raw<object>();

    readonly #project: PatternProject;

    // A new image starts another project, which must not replace the previous one.
    readonly #location = $derived.by(() => {
        if (this.#file?.startId === this.#project.startId) {
            return this.#file.location;
        }
        return undefined;
    });

    readonly canSave = $derived.by(() => !this.#isBusy && this.#project.pattern !== undefined);
    readonly hasUnsavedChanges = $derived.by(() => this.#project.history.position !== this.#savedPosition);
    readonly name = $derived(this.#location?.name);
    readonly title = $derived.by(() => this.name ?? getProjectTitle(this.#project.settings.fileName));

    /**
     * Creates a project that is not saved yet.
     * @param project The project to save.
     */
    constructor(project: PatternProject) {
        this.#project = project;
        this.#savedPosition = project.history.position;
    }

    get failure(): ProjectFileFailure | undefined {
        return this.#failure;
    }

    get isBusy(): boolean {
        return this.#isBusy;
    }

    /** Hides the last failure. */
    dismissFailure(): void {
        this.#failure = undefined;
    }

    /**
     * Saves the project in its file. The user chooses where to save a new project.
     * @returns True if the project is saved.
     */
    async save(): Promise<boolean> {
        return await this.#write(this.#location?.path);
    }

    /**
     * Saves the project in another file, chosen by the user.
     * @returns True if the project is saved.
     */
    async saveAs(): Promise<boolean> {
        return await this.#write(undefined);
    }

    /** Replaces the project with a blank one, which has no file yet. The changes are lost. */
    createNew(): void {
        if (!this.#isBusy) {
            log.info('New project.');
            this.#project.startBlank();
            this.#savedPosition = this.#project.history.position;
        }
    }

    /** Lets the user choose a file, then replaces the project with the one it contains. The changes are lost. */
    async open(): Promise<void> {
        if (this.#isBusy) {
            return;
        }

        this.#isBusy = true;
        await readProjectFile().match(
            async ({ data, location }) => {
                await this.#load(data, location);
            },
            error => {
                if (error.status === 'failed') {
                    this.#failure = { name: error.name ?? m.project(), reason: 'unreadable' };
                }
            },
        );
        this.#isBusy = false;
    }

    /**
     * Writes the project in a file.
     * @param path The file to replace, or undefined to let the user choose it.
     * @returns True if the project is saved.
     */
    async #write(path: string | undefined): Promise<boolean> {
        const snapshot = this.#project.createSnapshot();
        if (!snapshot || this.#isBusy) {
            return false;
        }

        // The project can still be edited while it is being saved.
        const { history, startId } = this.#project;
        const { position } = history;
        const name = this.title;

        this.#isBusy = true;
        const result = await encodeProject(snapshot)
            .mapErr(() => ({ name, status: 'failed' as const }))
            .andThen(data =>
                writeProjectFile({ data, name, path }).map(location => {
                    log.info(`Project saved: ${formatFileSize(data.length)}.`);
                    return location;
                }),
            );
        this.#isBusy = false;

        return result.match(
            location => {
                this.#file = { location, startId };
                this.#savedPosition = position;
                return true;
            },
            error => {
                if (error.status === 'failed') {
                    this.#failure = { name: error.name ?? name, reason: 'unwritable' };
                }
                return false;
            },
        );
    }

    /**
     * Replaces the project with the one of a file. It is kept if the file cannot be used.
     * @param data The content of the file.
     * @param location Where the file is.
     */
    async #load(data: Uint8Array, location: FileLocation): Promise<void> {
        const result = await decodeProject(data)
            .mapErr((error): ProjectFileError => error)
            .andThen(snapshot => decodeProjectImage(snapshot).map(image => ({ image, snapshot })));

        result.match(
            ({ image, snapshot }) => {
                const { columns, rows } = snapshot.pattern;
                log.info(`Project opened: ${columns} × ${rows}, ${formatFileSize(data.length)}.`);
                this.#project.restore(snapshot, image);
                this.#file = { location, startId: this.#project.startId };
                this.#savedPosition = this.#project.history.position;
            },
            reason => {
                log.warn(`The project cannot be opened: ${reason}.`);
                this.#failure = { name: location.name, reason };
            },
        );
    }
}
