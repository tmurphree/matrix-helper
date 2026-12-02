const PAGE_ROOT_ID = '__nuxt';

// tabindex="-1" is on the dialog itself, not in the tab order. Disabled controls are skipped for the same reason.
const TABBABLE_SELECTOR = ['a[href]', 'button', 'input', 'select', 'textarea', '[tabindex]'].join(', ');

export const keepFocusInsideDialog = ({ event, dialog }: { event: KeyboardEvent; dialog: HTMLElement | null }): void => {
    if (event.key !== 'Tab' || dialog === null) {
        return;
    }

    const tabbableControls = listTabbableControls(dialog);

    // An empty dialog would otherwise send Tab to the page behind it.
    event.preventDefault();

    if (tabbableControls.length === 0) {
        return;
    }

    focusCycledControl({ event, tabbableControls });
};

const listTabbableControls = (dialog: HTMLElement): HTMLElement[] => {
    return [...dialog.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)].filter(isTabbable);
};

const isTabbable = (element: HTMLElement): boolean => {
    if (element.hasAttribute('disabled') || element.tabIndex < 0) {
        return false;
    }

    return true;
};

const focusCycledControl = ({
    event,
    tabbableControls,
}: {
    event: KeyboardEvent;
    tabbableControls: HTMLElement[];
}): void => {
    const activeElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const activeIndex = activeElement === null ? -1 : tabbableControls.indexOf(activeElement);
    const firstControl = tabbableControls[0]!;
    const lastControl = tabbableControls[tabbableControls.length - 1]!;

    if (event.shiftKey) {
        const nextControl = activeIndex <= 0 ? lastControl : tabbableControls[activeIndex - 1]!;
        nextControl.focus();

        return;
    }

    const nextControl =
        activeIndex === -1 || activeIndex === tabbableControls.length - 1
            ? firstControl
            : tabbableControls[activeIndex + 1]!;
    nextControl.focus();
};

// The dialogs are teleported to body. inert on body would freeze the dialog too.
// Bootstrap 5.3 no longer gives .modal-open an overflow rule, so the lock is inline.
export const setPageBehindDialogBlocked = (blocked: boolean): void => {
    const pageRoot = document.getElementById(PAGE_ROOT_ID);

    if (pageRoot !== null) {
        pageRoot.inert = blocked;
    }

    document.body.classList.toggle('modal-open', blocked);
    document.body.style.overflow = blocked ? 'hidden' : '';
};
