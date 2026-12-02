import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { keepFocusInsideDialog, setPageBehindDialogBlocked } from './modal-layer';

const tabKey = ({ shiftKey = false }: { shiftKey?: boolean } = {}): KeyboardEvent => {
    return new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true, shiftKey });
};

describe('modal-layer', () => {
    let createdPageRoot = false;
    let dialog: HTMLDivElement;

    const pageRoot = (): HTMLElement => {
        const root = document.getElementById('__nuxt');

        if (root === null) {
            throw new Error('page root was not found');
        }

        return root;
    };

    const button = (id: string): HTMLButtonElement => {
        const control = dialog.querySelector<HTMLButtonElement>(`#${id}`);

        if (control === null) {
            throw new Error(`${id} button was not found`);
        }

        return control;
    };

    beforeEach((): void => {
        if (document.getElementById('__nuxt') === null) {
            const root = document.createElement('div');
            root.id = '__nuxt';
            document.body.appendChild(root);
            createdPageRoot = true;
        }

        pageRoot().inert = false;
        document.body.classList.remove('modal-open');

        dialog = document.createElement('div');
        dialog.tabIndex = -1;
        dialog.innerHTML = [
            '<button id="no" type="button">No</button>',
            '<span tabindex="-1">Skipped</span>',
            '<button id="disabled" type="button" disabled>Disabled</button>',
            '<button id="yes" type="button">Yes</button>',
        ].join('');
        document.body.appendChild(dialog);
    });

    afterEach((): void => {
        dialog.remove();
        setPageBehindDialogBlocked(false);

        if (createdPageRoot) {
            pageRoot().remove();
            createdPageRoot = false;
        }
    });

    describe('setPageBehindDialogBlocked', () => {
        it('marks the page inert and locks scroll while blocked', () => {
            setPageBehindDialogBlocked(true);

            expect(pageRoot().inert).toBe(true);
            expect(document.body.classList.contains('modal-open')).toBe(true);
            expect(document.body.style.overflow).toBe('hidden');
        });

        it('clears inert and the scroll lock when unblocked', () => {
            setPageBehindDialogBlocked(true);

            setPageBehindDialogBlocked(false);

            expect(pageRoot().inert).toBe(false);
            expect(document.body.classList.contains('modal-open')).toBe(false);
            expect(document.body.style.overflow).toBe('');
        });

        it('still toggles the scroll lock when the page root is missing', () => {
            const root = pageRoot();
            const parent = root.parentElement;
            root.remove();

            setPageBehindDialogBlocked(true);

            expect(document.body.classList.contains('modal-open')).toBe(true);
            expect(document.body.style.overflow).toBe('hidden');

            setPageBehindDialogBlocked(false);

            expect(document.body.classList.contains('modal-open')).toBe(false);
            expect(document.body.style.overflow).toBe('');

            parent?.appendChild(root);
        });
    });

    describe('keepFocusInsideDialog', () => {
        it('does nothing for a non-Tab key', () => {
            const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

            keepFocusInsideDialog({ event, dialog });

            expect(event.defaultPrevented).toBe(false);
        });

        it('does nothing when the dialog is missing', () => {
            const event = tabKey();

            keepFocusInsideDialog({ event, dialog: null });

            expect(event.defaultPrevented).toBe(false);
        });

        it('moves from the last control to the first on Tab', () => {
            button('yes').focus();
            const event = tabKey();

            keepFocusInsideDialog({ event, dialog });

            expect(event.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(button('no'));
        });

        it('moves from the first control to the last on Shift+Tab', () => {
            button('no').focus();
            const event = tabKey({ shiftKey: true });

            keepFocusInsideDialog({ event, dialog });

            expect(event.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(button('yes'));
        });

        it('moves back one control on Shift+Tab', () => {
            button('yes').focus();
            const event = tabKey({ shiftKey: true });

            keepFocusInsideDialog({ event, dialog });

            expect(document.activeElement).toBe(button('no'));
        });

        it('moves to the first control when focus is outside the dialog and not an HTML control', () => {
            const graphic = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            graphic.tabIndex = 0;
            document.body.appendChild(graphic);
            graphic.focus();
            const event = tabKey();

            keepFocusInsideDialog({ event, dialog });

            expect(document.activeElement).toBe(button('no'));
            graphic.remove();
        });

        it('moves from the dialog root to the first control on Tab', () => {
            dialog.focus();
            const event = tabKey();

            keepFocusInsideDialog({ event, dialog });

            expect(document.activeElement).toBe(button('no'));
        });

        it('moves from the dialog root to the last control on Shift+Tab', () => {
            dialog.focus();
            const event = tabKey({ shiftKey: true });

            keepFocusInsideDialog({ event, dialog });

            expect(document.activeElement).toBe(button('yes'));
        });

        it('stays on the only control', () => {
            button('no').remove();
            button('disabled').remove();
            button('yes').focus();
            const event = tabKey();

            keepFocusInsideDialog({ event, dialog });

            expect(event.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(button('yes'));
        });

        it('skips a disabled control', () => {
            button('no').focus();
            const event = tabKey();

            keepFocusInsideDialog({ event, dialog });

            expect(document.activeElement).toBe(button('yes'));
        });

        it('prevents Tab from leaving when the dialog has no tabbable controls', () => {
            dialog.innerHTML = '';
            const event = tabKey();

            keepFocusInsideDialog({ event, dialog });

            expect(event.defaultPrevented).toBe(true);
        });
    });
});
