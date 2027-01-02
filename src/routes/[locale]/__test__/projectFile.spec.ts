import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createImageFile, expectSize, renderPage } from './pageTesting';

type Ipc = typeof window.ipc;

describe('Project file', () => {
    const location = { name: 'Roses', path: 'C:/Roses.stch' };
    const openProject = vi.fn<Ipc['openProject']>();
    const saveProject = vi.fn<Ipc['saveProject']>();

    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal('ipc', { onWindowClose: () => () => undefined, openProject, saveProject });
        saveProject.mockResolvedValue({ location, status: 'saved' });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should save a project, then open it over another one', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expect.element(page.getByText('Unsaved changes')).toBeInTheDocument();
        await userEvent.keyboard('{Control>}s{/Control}');
        await expect.element(page.getByRole('button', { name: 'Roses' })).toHaveTextContent('Saved');

        // Change the pattern, then go back to the saved one.
        await page.getByRole('radio', { name: 'Circle' }).click();
        await expectSize(60, 60);
        const data = saveProject.mock.lastCall?.[0].data ?? new Uint8Array();
        openProject.mockResolvedValue({ data, location, status: 'opened' });
        await userEvent.keyboard('{Control>}o{/Control}');
        const alert = page.getByRole('alertdialog', { name: 'Save your changes?' });
        await alert.getByRole('button', { name: "Don't save" }).click();
        await expectSize(120, 60);
        await expect.element(page.getByText('cat.png')).toBeInTheDocument();
        await expect.element(page.getByText('#FF0000')).toBeInTheDocument();
        await expect.element(alert).not.toBeInTheDocument();
    });

    it('should save a project with the button, then in another file with the menu', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByRole('button', { exact: true, name: 'Save' }).click();
        await page.getByRole('button', { name: 'Roses' }).click();
        await page.getByRole('menuitem', { name: 'Save as' }).click();
        await expect
            .poll(() => saveProject.mock.calls.map(([{ name, path }]) => ({ name, path })))
            .toEqual([
                { name: 'cat', path: undefined },
                { name: 'Roses', path: undefined },
            ]);
    });

    it('should explain why a file cannot be opened', async () => {
        await renderPage();
        openProject.mockResolvedValue({ data: new Uint8Array(9), location, status: 'opened' });
        await page.getByRole('button', { name: 'My pattern' }).click();
        await page.getByRole('menuitem', { name: 'Open' }).click();
        const alert = page.getByRole('alertdialog', { name: 'This project cannot be opened' });
        await expect.element(alert).toHaveTextContent('"Roses" is damaged');
        await page.getByRole('button', { name: 'OK' }).click();
        await expect.element(alert).not.toBeInTheDocument();
    });

    it('should start a blank project, once the user agrees', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await expectSize(120, 60);
        await userEvent.keyboard('{Control>}n{/Control}');
        const alert = page.getByRole('alertdialog', { name: 'Save your changes?' });
        await alert.getByRole('button', { name: 'Cancel' }).click();
        await expect.element(alert).not.toBeInTheDocument();
        await expectSize(120, 60);

        await page.getByRole('button', { name: 'Unsaved changes' }).click();
        await page.getByRole('menuitem', { name: 'New' }).click();
        await alert.getByRole('button', { name: "Don't save" }).click();
        await expectSize(50, 50);
        await expect.element(page.getByText('Drop an image here')).toBeInTheDocument();
        await expect.element(page.getByText('New project')).toBeInTheDocument();
    });

    it('should only ask before importing an image if some work would be lost', async () => {
        await renderPage();
        await page.getByLabelText('Drop an image here').upload(await createImageFile('cat.png'));
        await page.getByLabelText('cat.png').upload(await createImageFile('dog.png'));
        await page.getByRole('button', { name: 'Change #FF0000' }).click();
        await page.getByLabelText('Hex').fill('#00FF00');
        await userEvent.keyboard('{Escape}');

        await page.getByLabelText('dog.png').upload(await createImageFile('bird.png'));
        const alert = page.getByRole('alertdialog', { name: 'Save your changes?' });
        await alert.getByRole('button', { name: 'Cancel' }).click();
        await expect.element(page.getByText('#00FF00')).toBeInTheDocument();

        await page.getByLabelText('dog.png').upload(await createImageFile('bird.png'));
        await alert.getByRole('button', { name: "Don't save" }).click();
        await expect.element(page.getByText('bird.png')).toBeInTheDocument();
        await expect.element(page.getByText('#FF0000')).toBeInTheDocument();
    });
});
