import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runEditorShortcut } from '../editorShortcuts';
import { Editor } from '$lib/editor/editor.svelte';
import { PatternProject } from '$lib/project/patternProject.svelte';

describe('runEditorShortcut', () => {
    let editor: Editor;
    let project: PatternProject;
    let isFlat = true;

    /**
     * Presses a key.
     * @param key The name of the key.
     * @param options The other keys that are pressed.
     * @param target The element that has the focus.
     * @returns The event, once it has been handled.
     */
    function press(key: string, options: KeyboardEventInit = {}, target: HTMLElement = document.body): KeyboardEvent {
        const event = new KeyboardEvent('keydown', { cancelable: true, key, ...options });
        target.addEventListener(
            'keydown',
            () => {
                runEditorShortcut(event, editor, project, isFlat);
            },
            { once: true },
        );
        target.dispatchEvent(event);
        return event;
    }

    /**
     * Counts the stitches of the pattern.
     * @returns The number of stitches.
     */
    function countStitches(): number {
        return (project.pattern?.palette ?? []).reduce((total, { count }) => total + count, 0);
    }

    // Two stitches, of which the first one is selected.
    beforeEach(() => {
        isFlat = true;
        project = new PatternProject();
        editor = new Editor(project);
        editor.selectTool('select');
        project.draw([0, 1], Symbol('test'));
        project.selection.selectCells([0]);
    });

    afterEach(() => {
        document.body.replaceChildren();
    });

    it('should copy, cut and paste', () => {
        press('c', { ctrlKey: true });
        press('v', { ctrlKey: true });
        expect(countStitches()).toBe(3);
        press('x', { metaKey: true });
        expect(countStitches()).toBe(2);
    });

    it('should delete, undo and redo', () => {
        press('Delete');
        expect(countStitches()).toBe(1);
        press('z', { ctrlKey: true });
        expect(countStitches()).toBe(2);
        press('y', { ctrlKey: true });
        expect(countStitches()).toBe(1);
        press('z', { ctrlKey: true });
        press('Z', { ctrlKey: true, shiftKey: true });
        expect(countStitches()).toBe(1);
    });

    it('should select a tool with a key pressed alone', () => {
        press('b');
        expect(editor.tool.name).toBe('draw');
        press('e', { ctrlKey: true });
        press('e', { altKey: true });
        press('E', { shiftKey: true });
        press('e', {}, document.body.appendChild(document.createElement('input')));
        expect(editor.tool.name).toBe('draw');

        // The key is in upper case with Caps Lock.
        press('E');
        expect(editor.tool.name).toBe('erase');
    });

    it('should leave the letters to an open menu', () => {
        const menu = document.body.appendChild(document.createElement('div'));
        menu.role = 'menu';
        press('b', {}, menu.appendChild(document.createElement('button')));
        expect(editor.tool.name).toBe('select');
    });

    it('should clear the selection', () => {
        press('Escape');
        expect(project.selection.cells).toEqual([]);
    });

    it('should leave the other keys to the browser', () => {
        expect(press('z').defaultPrevented).toBe(false);
        expect(press('r', { ctrlKey: true }).defaultPrevented).toBe(false);
        expect(press('z', { altKey: true, ctrlKey: true }).defaultPrevented).toBe(false);
        expect(press('z', { ctrlKey: true }).defaultPrevented).toBe(true);
    });

    it('should do nothing in a text field, except for Escape', () => {
        const input = document.body.appendChild(document.createElement('input'));
        press('Backspace', {}, input);
        press('x', { ctrlKey: true }, input);
        expect(countStitches()).toBe(2);
        press('Escape', {}, input);
        expect(project.selection.cells).toEqual([]);
    });

    it('should only undo and redo in 3D', () => {
        isFlat = false;
        press('c', { ctrlKey: true });
        press('v', { ctrlKey: true });
        press('x', { ctrlKey: true });
        press('Delete');
        press('Escape');
        press('b');
        expect(editor.tool.name).toBe('select');
        expect(countStitches()).toBe(2);
        expect(project.selection.cells).toEqual([0]);
        press('z', { ctrlKey: true });
        expect(countStitches()).toBe(0);
        press('y', { ctrlKey: true });
        expect(countStitches()).toBe(2);
    });

    it('should do nothing behind a dialog', () => {
        document.body.appendChild(document.createElement('div')).ariaModal = 'true';
        press('Delete');
        press('Escape');
        expect(countStitches()).toBe(2);
        expect(project.selection.cells).toEqual([0]);
    });
});
