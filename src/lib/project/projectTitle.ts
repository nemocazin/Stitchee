import { m } from '$lib/generated/paraglide/messages.js';

/**
 * Gives a title to a project.
 * @param fileName The name of the file of its image, if any.
 * @returns The name of the image without its extension, or a default title.
 */
export function getProjectTitle(fileName: string | undefined): string {
    return fileName?.replace(/\.[^.]+$/, '') ?? m.project_untitled();
}
